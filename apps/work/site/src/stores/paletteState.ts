/**
 * Search or do (Ctrl K) as the owner uses it: what was typed, the kind it is narrowed to, the results, the one
 * chosen, and what Enter does with it. The things of the page's own data are found at once; the papers and the
 * paths of changed files are asked of the server after a pause, one request at a time (a newer one gives up the
 * older). The palette sends nothing else: what it does opens a form, and the owner sends from there.
 * What was typed is no draft: the box starts empty each time it opens.
 */
import { ApiError } from '../api/workApi'
import { GIVE_UP_MS } from '../utils/answerWords'
import { OPEN_PIECE_DRAFT } from './placeState'
import type { PaletteItem } from '../utils/paletteItems'
import type { PaletteKind } from '../utils/paletteItems'
import type { SiteFound } from '../../../src/server/siteFacts'
import { allRows } from './activityState'
import { computed } from 'vue'
import { doItems } from '../utils/paletteItems'
import { drafts } from './placeState'
import { findText } from '../api/workApi'
import { focusList } from '../utils/focusList'
import { foundItems } from '../utils/paletteItems'
import { goTo } from './placeState'
import { localItems } from '../utils/paletteItems'
import { lost } from './workData'
import { nextTick } from 'vue'
import { now } from './workData'
import { openLawForm } from './lawFormState'
import { openRecord } from './recordState'
import { overlay } from './placeState'
import { place } from './placeState'
import { queryWords } from '../utils/paletteRank'
import { rankItems } from '../utils/paletteRank'
import { recordOn } from './recordState'
import { ref } from 'vue'
import { sending } from './writeState'
import { shallowRef } from 'vue'
import { site } from './workData'
import { useCopy } from '../composables/useCopy'
import { watch } from 'vue'

/** A kind Tab narrows to; none shows everything. */
export type Narrow = '' | Exclude<PaletteKind, 'do'>

/** What the server is asked after a keystroke has been still this long, and for at least this many characters. */
const PAUSE_MS = 250
const SEARCH_LEAST = 2
/** The longest query: the server's own limit, and the longest title a piece is opened with from here. */
export const QUERY_MOST = 200
const HERE_MOST = 8
const PAPERS_MOST = 5
const FILES_MOST = 4
const NARROWED_MOST = 30
const SECOND_MS = 1000

/** The kinds Tab goes through, round to everything. */
const NARROWS: readonly Narrow[] = ['', 'piece', 'question', 'law', 'event', 'paper', 'file']

/** What the footer says Tab does, for each kind: `only pieces`. */
export const NARROW_WORDS: Readonly<Record<Narrow, string>> = {
  '': 'everything',
  'piece': 'pieces',
  'question': 'questions',
  'law': 'laws',
  'event': 'events',
  'paper': 'papers',
  'file': 'files',
}

type Group = { readonly title: 'Go to' | 'Do'; readonly items: readonly PaletteItem[] }

/** What was typed. */
export const query = ref('')
export const narrow = ref<Narrow>('')

const chosenId = ref('')
const problem = ref('')
const notice = ref('')
const found = shallowRef<{ readonly query: string; readonly hits: SiteFound }>()
const { copy } = useCopy()
let controller: AbortController | undefined
let timer: ReturnType<typeof setTimeout> | undefined

const needle = computed(() => {
  return query.value.trim()
})

/** The words of the query, small: what is marked in the items of the page's data. */
export const words = computed(() => {
  return queryWords(query.value)
})

/** The server looks for the whole query as one phrase, so that is what is marked in what it found. */
export const phrase = computed(() => {
  return needle.value.toLowerCase()
})

const view = computed(() => {
  return { piece: place.value.startsWith('w-') ? place.value : '' }
})

const here = computed(() => {
  return site.value ? rankItems(localItems(site.value, allRows.value, now.value), query.value, view.value) : []
})

const isAsked = computed(() => {
  const isKind = narrow.value === '' || narrow.value === 'paper' || narrow.value === 'file'
  return (
    overlay.value === 'search' &&
    isKind &&
    needle.value.length >= SEARCH_LEAST &&
    needle.value.length <= QUERY_MOST
  )
})

/** What the server found for what is typed now: never what it found for an older query. */
const foundNow = computed(() => {
  const answer = found.value?.query === needle.value ? found.value.hits : undefined
  return site.value && answer ? foundItems(answer, site.value) : []
})

const isWaiting = computed(() => {
  return isAsked.value && found.value?.query !== needle.value && !problem.value
})

function ofKind(kind: PaletteKind): PaletteItem[] {
  return [...here.value, ...foundNow.value].filter((one) => {
    return one.kind === kind
  })
}

const goItems = computed((): PaletteItem[] => {
  if (narrow.value) {
    return ofKind(narrow.value).slice(0, NARROWED_MOST)
  }
  return [
    ...here.value.slice(0, HERE_MOST),
    ...ofKind('paper').slice(0, PAPERS_MOST),
    ...ofKind('file').slice(0, FILES_MOST),
  ]
})

const doNow = computed((): PaletteItem[] => {
  return narrow.value
    ? []
    : doItems({
        ...(sending.value || !recordOn.value ? {} : { recordOn: recordOn.value.label }),
        typed: needle.value,
        isLost: Boolean(lost.value),
      })
})

/** The groups of the list, in the order they are drawn; one with nothing in it is not here. */
export const groups = computed((): Group[] => {
  const all: Group[] = [
    { title: 'Go to', items: goItems.value },
    { title: 'Do', items: doNow.value },
  ]
  return all.filter((group) => {
    return group.items.length > 0
  })
})

const items = computed(() => {
  return [...goItems.value, ...doNow.value]
})

/** Whether there is nothing to go to for a query: the list says so above what can be done. */
export const hasNothingToGoTo = computed(() => {
  return goItems.value.length === 0 && needle.value !== '' && !isWaiting.value
})

/** The item Enter acts on: the one chosen, else the first. */
export const current = computed(() => {
  return (
    items.value.find((one) => {
      return one.id === chosenId.value
    }) ?? items.value[0]
  )
})

/** The line under the list: what the server is doing, what it refused, what there is more of. */
export const status = computed(() => {
  if (notice.value) {
    return notice.value
  }
  if (problem.value) {
    return `Papers and files were not searched: ${problem.value}.`
  }
  if (isWaiting.value) {
    return 'Searching papers and files'
  }
  return found.value?.query === needle.value && found.value.hits.more && isAsked.value
    ? 'There are more hits: type more of it'
    : ''
})

function whyNot(thrown: unknown): string {
  if (thrown instanceof ApiError) {
    return thrown.message
  }
  return thrown instanceof DOMException && thrown.name === 'TimeoutError'
    ? `the server gave no answer in ${GIVE_UP_MS / SECOND_MS} s`
    : 'the server does not answer'
}

async function search(): Promise<void> {
  const mine = new AbortController()
  controller = mine
  const asked = needle.value
  try {
    const hits = await findText(asked, AbortSignal.any([mine.signal, AbortSignal.timeout(GIVE_UP_MS)]))
    if (controller === mine) {
      found.value = { query: asked, hits }
    }
  } catch (thrown) {
    if (controller === mine) {
      problem.value = whyNot(thrown)
    }
  } finally {
    if (controller === mine) {
      controller = undefined
    }
  }
}

/** Whatever is under way or waiting is given up; a search starts once the typing has been still, unless it is known. */
function schedule(): void {
  clearTimeout(timer)
  controller?.abort()
  controller = undefined
  problem.value = ''
  notice.value = ''
  if (overlay.value !== 'search') {
    found.value = undefined
  } else if (isAsked.value && found.value?.query !== needle.value) {
    timer = setTimeout(() => {
      void search()
    }, PAUSE_MS)
  }
}

watch([needle, isAsked], schedule)

watch(query, () => {
  chosenId.value = ''
})

/** Opens the palette empty, narrowed to a kind or to none. */
export function openPalette(to: Narrow = ''): void {
  query.value = ''
  narrow.value = to
  chosenId.value = ''
  overlay.value = 'search'
}

const after = computed((): Narrow => {
  return NARROWS[(NARROWS.indexOf(narrow.value) + 1) % NARROWS.length] ?? ''
})

/** What the footer says the next Tab does: `only pieces`. */
export const nextNarrowWords = computed(() => {
  return after.value ? `only ${NARROW_WORDS[after.value]}` : 'show everything'
})

/** Narrows to the next kind, round to everything (Tab). */
export function narrowNext(): boolean {
  narrow.value = after.value
  chosenId.value = ''
  return true
}

/** Chooses the next item or the one before; the last and the first stay. */
export function move(step: 1 | -1): boolean {
  const at = items.value.findIndex((one) => {
    return one.id === current.value?.id
  })
  const next = items.value[Math.min(Math.max(at + step, 0), items.value.length - 1)]
  if (next) {
    chosenId.value = next.id
  }
  return Boolean(next)
}

export function choose(one: PaletteItem): void {
  chosenId.value = one.id
}

/** Goes where the palette leaves for: the overlay closes, and the list of the place has the focus. */
function leaveFor(act: () => void): void {
  overlay.value = ''
  act()
  void nextTick(focusList)
}

function copyPath(path: string): void {
  copy(path).then(
    () => {
      overlay.value = ''
    },
    () => {
      notice.value = 'The browser refused the copy'
    }
  )
}

/** The title is handed to the Open a piece form as its draft. */
function openPiece(): void {
  if (needle.value) {
    drafts[OPEN_PIECE_DRAFT] = needle.value
  }
  overlay.value = 'open'
}

/** The law form is in Laws: it opens once the place is. */
async function makeLaw(): Promise<void> {
  overlay.value = ''
  goTo('laws')
  await nextTick()
  openLawForm('make')
}

/** Does what Enter does on an item: goes there, copies its path, or opens the form of the thing to do. */
export function run(one: PaletteItem): void {
  const { go } = one
  if ('to' in go) {
    leaveFor(() => {
      goTo(go.to, go.name)
    })
  } else if ('copy' in go) {
    copyPath(go.copy)
  } else if (go.does === 'record') {
    overlay.value = ''
    openRecord()
  } else if (go.does === 'open') {
    openPiece()
  } else {
    void makeLaw()
  }
}

/** Enter: does what the chosen item says. */
export function runCurrent(): boolean {
  if (current.value) {
    run(current.value)
  }
  return Boolean(current.value)
}

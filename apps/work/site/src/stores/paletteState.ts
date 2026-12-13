/**
 * Search or do (Ctrl K) as the owner uses it: what was typed, the kind it is narrowed to, the results, the one
 * chosen, and what Enter does with it. The things of the page's own data are found at once; the papers and the
 * paths of changed files are asked of the server after a pause, one request at a time (a newer one gives up the
 * older). The palette sends nothing else: what it does opens a form, and the owner sends from there.
 * What was typed is no draft: the box starts empty each time it opens.
 */
import { ApiError } from '../api/workApi'
import { REQUEST_TIMEOUT_MS } from '../utils/answers'
import { OPEN_PIECE_DRAFT } from './placeState'
import type { PaletteItem } from '../utils/paletteItems'
import type { PaletteKind } from '../utils/paletteItems'
import type { SiteFound } from '../../../src/server/siteFacts'
import { allRows } from './activityState'
import { computed } from 'vue'
import { doItems } from '../utils/paletteItems'
import { drafts } from './placeState'
import { searchPapersAndFiles } from '../api/workApi'
import { focusList } from '../utils/focusList'
import { serverHitItems } from '../utils/paletteItems'
import { goTo } from './placeState'
import { siteDataItems } from '../utils/paletteItems'
import { connectionLost } from './siteData'
import { nextTick } from 'vue'
import { now } from './siteData'
import { openLawForm } from './lawFormState'
import { openRecordForm } from './recordState'
import { overlay } from './placeState'
import { place } from './placeState'
import { queryWords } from '../utils/paletteRank'
import { rankItems } from '../utils/paletteRank'
import { recordOn } from './recordState'
import { ref } from 'vue'
import { writeUnderWay } from './writeState'
import { shallowRef } from 'vue'
import { site } from './siteData'
import { useCopy } from '../composables/useCopy'
import { watch } from 'vue'

/** A kind Tab narrows to; none shows everything. */
export type PaletteNarrowing = '' | Exclude<PaletteKind, 'do'>

/** What the server is asked after a keystroke has been still this long, and for at least this many characters. */
const SEARCH_PAUSE_MS = 250
const SEARCH_LEAST = 2
/** The longest query: the server's own limit, and the longest title a piece is opened with from here. */
export const QUERY_MOST = 200
const LOCAL_ITEMS_MOST = 8
const PAPERS_MOST = 5
const FILES_MOST = 4
const NARROWED_MOST = 30
const SECOND_MS = 1000

/** The kinds Tab goes through, round to everything. */
const NARROWINGS: readonly PaletteNarrowing[] = ['', 'piece', 'question', 'law', 'event', 'paper', 'file']

/** What the footer says Tab does, for each kind: `only pieces`. */
export const NARROWING_WORDS: Readonly<Record<PaletteNarrowing, string>> = {
  '': 'everything',
  'piece': 'pieces',
  'question': 'questions',
  'law': 'laws',
  'event': 'events',
  'paper': 'papers',
  'file': 'files',
}

type ItemGroup = { readonly title: 'Go to' | 'Do'; readonly items: readonly PaletteItem[] }

/** What is typed in the box. */
export const query = ref('')
/** The kind Tab narrowed the results to; none for every kind. */
export const narrowing = ref<PaletteNarrowing>('')

const chosenId = ref('')
const searchProblem = ref('')
const notice = ref('')
const serverHits = shallowRef<{ readonly query: string; readonly hits: SiteFound }>()
const { copy } = useCopy()
let searchController: AbortController | undefined
let searchTimer: ReturnType<typeof setTimeout> | undefined

const trimmedQuery = computed(() => {
  return query.value.trim()
})

/** The words of the query, small: what is marked in the items of the page's data. */
export const words = computed(() => {
  return queryWords(query.value)
})

/** The server looks for the whole query as one phrase, so that is what is marked in what it found. */
export const phrase = computed(() => {
  return trimmedQuery.value.toLowerCase()
})

const paletteView = computed(() => {
  return { piece: place.value.startsWith('w-') ? place.value : '' }
})

const localItemsRanked = computed(() => {
  return site.value
    ? rankItems(siteDataItems(site.value, allRows.value, now.value), query.value, paletteView.value)
    : []
})

const isServerAsked = computed(() => {
  const isKind = narrowing.value === '' || narrowing.value === 'paper' || narrowing.value === 'file'
  return (
    overlay.value === 'search' &&
    isKind &&
    trimmedQuery.value.length >= SEARCH_LEAST &&
    trimmedQuery.value.length <= QUERY_MOST
  )
})

/** What the server found for what is typed now: never what it found for an older query. */
const serverItemsNow = computed(() => {
  const answer = serverHits.value?.query === trimmedQuery.value ? serverHits.value.hits : undefined
  return site.value && answer ? serverHitItems(answer, site.value) : []
})

const isWaiting = computed(() => {
  return isServerAsked.value && serverHits.value?.query !== trimmedQuery.value && !searchProblem.value
})

function itemsOfKind(kind: PaletteKind): PaletteItem[] {
  return [...localItemsRanked.value, ...serverItemsNow.value].filter((one) => {
    return one.kind === kind
  })
}

const goItems = computed((): PaletteItem[] => {
  if (narrowing.value) {
    return itemsOfKind(narrowing.value).slice(0, NARROWED_MOST)
  }
  return [
    ...localItemsRanked.value.slice(0, LOCAL_ITEMS_MOST),
    ...itemsOfKind('paper').slice(0, PAPERS_MOST),
    ...itemsOfKind('file').slice(0, FILES_MOST),
  ]
})

const doItemsNow = computed((): PaletteItem[] => {
  return narrowing.value
    ? []
    : doItems({
        ...(writeUnderWay.value || !recordOn.value ? {} : { recordOn: recordOn.value.label }),
        typed: trimmedQuery.value,
        isLost: Boolean(connectionLost.value),
      })
})

/** The groups of the list, in the order they are drawn; one with nothing in it is not here. */
export const groups = computed((): ItemGroup[] => {
  const all: ItemGroup[] = [
    { title: 'Go to', items: goItems.value },
    { title: 'Do', items: doItemsNow.value },
  ]
  return all.filter((group) => {
    return group.items.length > 0
  })
})

const items = computed(() => {
  return [...goItems.value, ...doItemsNow.value]
})

/** Whether there is nothing to go to for a query: the list says so above what can be done. */
export const hasNothingToGoTo = computed(() => {
  return goItems.value.length === 0 && trimmedQuery.value !== '' && !isWaiting.value
})

/** The item Enter acts on: the one chosen, else the first. */
export const chosenItem = computed(() => {
  return (
    items.value.find((one) => {
      return one.id === chosenId.value
    }) ?? items.value[0]
  )
})

/** The line under the list: what the server is doing, what it refused, what there is more of. */
export const footerStatus = computed(() => {
  if (notice.value) {
    return notice.value
  }
  if (searchProblem.value) {
    return `Papers and files were not searched: ${searchProblem.value}.`
  }
  if (isWaiting.value) {
    return 'Searching papers and files'
  }
  return serverHits.value?.query === trimmedQuery.value && serverHits.value.hits.more && isServerAsked.value
    ? 'There are more hits: type more of it'
    : ''
})

function searchFailureWords(thrown: unknown): string {
  if (thrown instanceof ApiError) {
    return thrown.message
  }
  return thrown instanceof DOMException && thrown.name === 'TimeoutError'
    ? `the server gave no answer in ${REQUEST_TIMEOUT_MS / SECOND_MS} s`
    : 'the server does not answer'
}

async function searchServer(): Promise<void> {
  const mine = new AbortController()
  searchController = mine
  const asked = trimmedQuery.value
  try {
    const hits = await searchPapersAndFiles(
      asked,
      AbortSignal.any([mine.signal, AbortSignal.timeout(REQUEST_TIMEOUT_MS)])
    )
    if (searchController === mine) {
      serverHits.value = { query: asked, hits }
    }
  } catch (thrown) {
    if (searchController === mine) {
      searchProblem.value = searchFailureWords(thrown)
    }
  } finally {
    if (searchController === mine) {
      searchController = undefined
    }
  }
}

/** Whatever is under way or waiting is given up; a search starts once the typing has been still, unless it is known. */
function scheduleServerSearch(): void {
  clearTimeout(searchTimer)
  searchController?.abort()
  searchController = undefined
  searchProblem.value = ''
  notice.value = ''
  if (overlay.value !== 'search') {
    serverHits.value = undefined
  } else if (isServerAsked.value && serverHits.value?.query !== trimmedQuery.value) {
    searchTimer = setTimeout(() => {
      void searchServer()
    }, SEARCH_PAUSE_MS)
  }
}

watch([trimmedQuery, isServerAsked], scheduleServerSearch)

watch(query, () => {
  chosenId.value = ''
})

/** Opens the palette empty, narrowed to a kind or to none. */
export function openPalette(to: PaletteNarrowing = ''): void {
  query.value = ''
  narrowing.value = to
  chosenId.value = ''
  overlay.value = 'search'
}

const nextNarrowing = computed((): PaletteNarrowing => {
  return NARROWINGS[(NARROWINGS.indexOf(narrowing.value) + 1) % NARROWINGS.length] ?? ''
})

/** What the footer says the next Tab does: `only pieces`. */
export const nextNarrowingWords = computed(() => {
  return nextNarrowing.value ? `only ${NARROWING_WORDS[nextNarrowing.value]}` : 'show everything'
})

/** Narrows to the next kind, round to everything (Tab). */
export function narrowToNextKind(): boolean {
  narrowing.value = nextNarrowing.value
  chosenId.value = ''
  return true
}

/** Chooses the next item or the one before; the last and the first stay. */
export function moveChoice(step: 1 | -1): boolean {
  const at = items.value.findIndex((one) => {
    return one.id === chosenItem.value?.id
  })
  const next = items.value[Math.min(Math.max(at + step, 0), items.value.length - 1)]
  if (next) {
    chosenId.value = next.id
  }
  return Boolean(next)
}

/** Makes an item the one Enter acts on. */
export function chooseItem(one: PaletteItem): void {
  chosenId.value = one.id
}

/** Goes where the palette leaves for: the overlay closes, and the list of the place has the focus. */
function closePaletteAnd(act: () => void): void {
  overlay.value = ''
  act()
  void nextTick(focusList)
}

function copyPathAndClose(path: string): void {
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
function openPieceFormWithTitle(): void {
  if (trimmedQuery.value) {
    drafts[OPEN_PIECE_DRAFT] = trimmedQuery.value
  }
  overlay.value = 'open'
}

/** The law form is in Laws: it opens once the place is. */
async function openMakeLawForm(): Promise<void> {
  overlay.value = ''
  goTo('laws')
  await nextTick()
  openLawForm('make')
}

/** Does what Enter does on an item: goes there, copies its path, or opens the form of the thing to do. */
export function runItem(one: PaletteItem): void {
  const { go } = one
  if ('to' in go) {
    closePaletteAnd(() => {
      goTo(go.to, go.name)
    })
  } else if ('copy' in go) {
    copyPathAndClose(go.copy)
  } else if (go.does === 'record') {
    overlay.value = ''
    openRecordForm()
  } else if (go.does === 'open') {
    openPieceFormWithTitle()
  } else {
    void openMakeLawForm()
  }
}

/** Enter: does what the chosen item says. */
export function runChosenItem(): boolean {
  if (chosenItem.value) {
    runItem(chosenItem.value)
  }
  return Boolean(chosenItem.value)
}

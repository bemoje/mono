/**
 * Search or do (Ctrl K) as the owner uses it: what was typed, the kind it is narrowed to, the results, the one
 * chosen, and what Enter does with it. The things of the page's own data are found at once; the papers and the
 * paths of changed files are asked of the server after a pause, one request at a time (a newer one gives up the
 * older). The palette sends nothing else: what it does opens a form, and the owner sends from there.
 * What was typed is no draft: the box starts empty each time it opens.
 */
import { OPEN_PIECE_DRAFT } from './draftState'
import type { PaletteItem } from '../utils/paletteItems'
import type { PaletteKind } from '../utils/paletteItems'
import type { SiteFound } from '../../../src/server/siteFacts'
import { allRows } from './activityState'
import { computed } from 'vue'
import { doItems } from '../utils/paletteItems'
import { drafts } from './draftState'
import { failureWords } from '../api/requestFailure'
import { searchPapersAndFiles } from '../api/workApi'
import { focusList } from '../utils/focusList'
import { serverHitItems } from '../utils/paletteItems'
import { goTo } from './placeState'
import { isPiecePlace } from '../utils/pieceNames'
import { siteDataItems } from '../utils/paletteItems'
import { connectionLost } from './siteData'
import { nextTick } from 'vue'
import { nowMs } from './siteData'
import { openLawForm } from './lawFormState'
import { openRecordForm } from './recordState'
import { overlay } from './placeState'
import { place } from './placeState'
import { queryWords } from '../utils/paletteRank'
import { rankItems } from '../utils/paletteRank'
import { recordTarget } from './recordState'
import { ref } from 'vue'
import { writeUnderWay } from './writeState'
import { shallowRef } from 'vue'
import { siteFacts } from './siteData'
import { useCopy } from '../composables/useCopy'
import { watch } from 'vue'

/** A kind Tab narrows to; none shows everything. */
export type PaletteNarrowing = '' | Exclude<PaletteKind, 'do'>

/** What the server is asked after a keystroke has been still this long, and for at least this many characters. */
const SEARCH_PAUSE_MS = 250
const SEARCH_MIN_LENGTH = 2
/** The longest query: the server's own limit, and the longest title a piece is opened with from here. */
export const QUERY_MAX_LENGTH = 200
const LOCAL_ITEMS_MAX = 8
const PAPERS_MAX = 5
const FILES_MAX = 4
const NARROWED_ITEMS_MAX = 30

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
export const paletteQuery = ref('')
/** The kind Tab narrowed the results to; none for every kind. */
export const paletteNarrowing = ref<PaletteNarrowing>('')

const chosenId = ref('')
const searchProblem = ref('')
const serverHits = shallowRef<{ readonly query: string; readonly hits: SiteFound }>()
const { failed: copyFailed, copy } = useCopy()
let searchController: AbortController | undefined
let searchTimer: ReturnType<typeof setTimeout> | undefined

const trimmedQuery = computed(() => {
  return paletteQuery.value.trim()
})

/** The words of the query, small: what is marked in the items of the page's data. */
export const markedWords = computed(() => {
  return queryWords(paletteQuery.value)
})

/** The server looks for the whole query as one phrase, so that is what is marked in what it found. */
export const markedPhrase = computed(() => {
  return trimmedQuery.value.toLowerCase()
})

const paletteView = computed(() => {
  return { piece: isPiecePlace(place.value) ? place.value : '' }
})

const localItemsRanked = computed(() => {
  return siteFacts.value
    ? rankItems(siteDataItems(siteFacts.value, allRows.value, nowMs.value), paletteQuery.value, paletteView.value)
    : []
})

const isServerAsked = computed(() => {
  const narrowingAllowsServerSearch =
    paletteNarrowing.value === '' || paletteNarrowing.value === 'paper' || paletteNarrowing.value === 'file'
  return (
    overlay.value === 'search' &&
    narrowingAllowsServerSearch &&
    trimmedQuery.value.length >= SEARCH_MIN_LENGTH &&
    trimmedQuery.value.length <= QUERY_MAX_LENGTH
  )
})

/** What the server found for what is typed now: never what it found for an older query. */
const serverItemsNow = computed(() => {
  const answer = serverHits.value?.query === trimmedQuery.value ? serverHits.value.hits : undefined
  return siteFacts.value && answer ? serverHitItems(answer, siteFacts.value) : []
})

const isAwaitingServerHits = computed(() => {
  return isServerAsked.value && serverHits.value?.query !== trimmedQuery.value && !searchProblem.value
})

function itemsOfKind(kind: PaletteKind): PaletteItem[] {
  return [...localItemsRanked.value, ...serverItemsNow.value].filter((one) => {
    return one.kind === kind
  })
}

const goItems = computed((): PaletteItem[] => {
  if (paletteNarrowing.value) {
    return itemsOfKind(paletteNarrowing.value).slice(0, NARROWED_ITEMS_MAX)
  }
  return [
    ...localItemsRanked.value.slice(0, LOCAL_ITEMS_MAX),
    ...itemsOfKind('paper').slice(0, PAPERS_MAX),
    ...itemsOfKind('file').slice(0, FILES_MAX),
  ]
})

const doItemsNow = computed((): PaletteItem[] => {
  if (paletteNarrowing.value) {
    return []
  }
  const recordLabel = writeUnderWay.value ? undefined : recordTarget.value?.label
  return doItems({ recordLabel, typed: trimmedQuery.value, isConnectionLost: Boolean(connectionLost.value) })
})

/** The groups of the list, in the order they are drawn; one with nothing in it is not here. */
export const paletteGroups = computed((): ItemGroup[] => {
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
  return goItems.value.length === 0 && trimmedQuery.value !== '' && !isAwaitingServerHits.value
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
  if (copyFailed.value) {
    return 'The browser refused the copy'
  }
  if (searchProblem.value) {
    return `Papers and files were not searched: ${searchProblem.value}.`
  }
  if (isAwaitingServerHits.value) {
    return 'Searching papers and files'
  }
  return serverHits.value?.query === trimmedQuery.value && serverHits.value.hits.more && isServerAsked.value
    ? 'There are more hits: type more of it'
    : ''
})

async function searchServer(): Promise<void> {
  const thisSearch = new AbortController()
  searchController = thisSearch
  const asked = trimmedQuery.value
  try {
    const hits = await searchPapersAndFiles(asked, thisSearch.signal)
    if (searchController === thisSearch) {
      serverHits.value = { query: asked, hits }
    }
  } catch (thrown) {
    if (searchController === thisSearch) {
      searchProblem.value = failureWords(thrown)
    }
  } finally {
    if (searchController === thisSearch) {
      searchController = undefined
    }
  }
}

/**
 * Gives up the search under way or waiting, with what it found or refused; a new one starts once the typing has been
 * still, unless what it would find is known.
 */
function restartServerSearch(): void {
  clearTimeout(searchTimer)
  searchController?.abort()
  searchController = undefined
  searchProblem.value = ''
  if (overlay.value !== 'search') {
    serverHits.value = undefined
  } else if (isServerAsked.value && serverHits.value?.query !== trimmedQuery.value) {
    searchTimer = setTimeout(() => {
      void searchServer()
    }, SEARCH_PAUSE_MS)
  }
}

watch([trimmedQuery, isServerAsked], restartServerSearch)

watch(paletteQuery, () => {
  chosenId.value = ''
})

/** Opens the palette empty, narrowed to a kind or to none. */
export function openPalette(to: PaletteNarrowing = ''): void {
  paletteQuery.value = ''
  paletteNarrowing.value = to
  chosenId.value = ''
  overlay.value = 'search'
}

const nextNarrowing = computed((): PaletteNarrowing => {
  return NARROWINGS[(NARROWINGS.indexOf(paletteNarrowing.value) + 1) % NARROWINGS.length] ?? ''
})

/** What the footer says the next Tab does: `only pieces`. */
export const nextNarrowingWords = computed(() => {
  return nextNarrowing.value ? `only ${NARROWING_WORDS[nextNarrowing.value]}` : 'show everything'
})

/** Narrows to the next kind, round to everything (Tab). */
export function narrowToNextKind(): boolean {
  paletteNarrowing.value = nextNarrowing.value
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

/** The palette stays open when the browser refuses the copy: its footer says so. */
async function copyPathAndClose(path: string): Promise<void> {
  if (await copy(path)) {
    overlay.value = ''
  }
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
    void copyPathAndClose(go.copy)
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

import { computed } from 'vue'
import { fromOldAddress } from '../utils/oldAddress'
import { isWorkOrTaskName } from '../utils/workNames'
import { lawBook } from './lawData'
import { questionRowName } from '../utils/questionNames'
import { reactive } from 'vue'
import { ref } from 'vue'
import { reports } from './reportData'
import { shallowRef } from 'vue'
import { toError } from '@bemoje/fn/toError'
import { watch } from 'vue'

const ADDRESS_NAME_MAX_LENGTH = 400
const CONTROL_CHARACTERS = /\p{Cc}/u
const QUESTION_NAME = /^Q\d+$/

/** A place: the front page, the page of a work, Laws, Reports. */
export type Place = 'front' | 'work' | 'laws' | 'reports'

/** What a list is narrowed by: its chip. */
export type ListFilter = { chip?: string }

/** A form in place of, or above, what is shown: recording, closing, holding or starting, a law's. */
export type FormName =
  'record' | 'close' | 'hold' | 'start' | 'law-make' | 'law-change' | 'law-repeal' | 'situation'

/** An overlay over the page: the keys, or Search or do. */
export type OverlayName = 'keys' | 'search'

// The name is a question on the front page, a work's or a task's on its page, a
// law's or a report's elsewhere. A row is of a work's page: a subtask, a
// question or a paper.
type Address = { readonly place: Place; readonly name: string; readonly row: string }

// The place, name and row an address says, an old one's too; the front page
// when it says none.
function parseAddress(hash: string): Address {
  const [first = '', second = ''] = fromOldAddress(hash).replace(/^#\/?/, '').split('/')
  if (first === 'laws' || first === 'reports') {
    return { place: first, name: decodedOrEmpty(second), row: '' }
  }
  if (isWorkOrTaskName(first)) {
    return { place: 'work', name: first, row: decodedOrEmpty(second) }
  }
  return { place: 'front', name: QUESTION_NAME.test(first) ? first : '', row: '' }
}

function decodedOrEmpty(text: string): string {
  try {
    const decoded = decodeURIComponent(text)
    const isPart = decoded.length <= ADDRESS_NAME_MAX_LENGTH && !CONTROL_CHARACTERS.test(decoded)
    return isPart ? decoded : ''
  } catch (error) {
    if (!(error instanceof URIError)) {
      throw toError(error)
    }
    return ''
  }
}

const address = shallowRef<Address>(parseAddress(location.hash))

/**
 * Where the owner is, as the address says: kept after `#` (`#/Q21`, `#/w-12/subtask-3`, `#/laws/LAW-4`), so a reload
 * and the back button keep it.
 */
export const place = computed<Place>(() => {
  return address.value.place
})

/** The name the address says, not matched against the data: the work of its page, a question of the front page. */
export const addressName = computed(() => {
  return address.value.name
})

/** The row the address says of a work's page: a subtask, a question, a paper. */
export const addressRow = computed(() => {
  return address.value.row
})

/** Counted up each time the owner goes somewhere, so that the same address scrolls to it again. */
export const visit = ref(0)

// The names of the rows of a list; none before its data is here.
const namesOfRows = computed(() => {
  if (place.value === 'reports') {
    return (
      reports.value &&
      new Set(
        reports.value.map(({ name }) => {
          return name
        })
      )
    )
  }
  const book = place.value === 'laws' ? lawBook.value : undefined
  return (
    book &&
    new Set([
      ...book.laws.map((law) => {
        return `LAW-${law.number}`
      }),
      ...book.proposals.map(questionRowName),
    ])
  )
})

// Whether the place is a list: its name counts only when the data holds it.
const isList = computed(() => {
  return place.value === 'laws' || place.value === 'reports'
})

/** The selected thing's name: of a list, only when its data holds it. */
export const selectedName = computed(() => {
  const { name } = address.value
  return !isList.value || namesOfRows.value?.has(name) ? name : ''
})

/** Each list's filter, by place. */
export const filters = reactive<Record<string, ListFilter>>({})

/** The form open; none. */
export const openFormName = ref<FormName | ''>('')

/** The one overlay open over the page; none. */
export const overlay = ref<OverlayName | ''>('')

/** Opens an overlay over the page, in place of the one open. */
export function showOverlay(name: OverlayName): void {
  overlay.value = name
}

/** Closes the overlay open over the page. */
export function closeOverlay(): void {
  overlay.value = ''
}

/** The address of a place, of a thing of it, and of a row of a work's page. */
export function hrefOf(where: Place, name: string = '', row: string = ''): string {
  return hashOfAddress({ place: where, name, row })
}

function hashOfAddress({ place: where, name, row }: Address): string {
  if (where === 'front') {
    return `#/${name}`
  }
  if (where === 'work') {
    return `#/${name}${row ? `/${encodeURIComponent(row)}` : ''}`
  }
  return `#/${where}${name ? `/${encodeURIComponent(name)}` : ''}`
}

/**
 * Whether `hash` says the place, thing and row in view; before the change of address is followed, the one it
 * leaves.
 */
export function isAddressInView(hash: string): boolean {
  return hashOfAddress(parseAddress(hash)) === hashOfAddress(address.value)
}

/** Goes to a place, as a new entry of the history: back comes here again. The place is this one at once. */
export function goTo(where: Place, name: string = '', row: string = ''): void {
  address.value = { place: where, name, row }
  location.hash = hashOfAddress(address.value)
  visit.value++
}

/** Goes to an address the server or a link of a text gives. */
export function goToAddress(text: string): void {
  address.value = parseAddress(`#/${text}`)
  location.hash = `#/${text}`
  visit.value++
}

/** Selects a thing of this list, in the same entry of the history: back goes to the place before, not the row. */
export function selectName(name: string): void {
  address.value = { place: place.value, name, row: '' }
  history.replaceState(history.state, '', hashOfAddress(address.value))
}

/** Shows another row of the work's page, or none, in the same entry of the history. */
export function selectRow(row: string): void {
  address.value = { ...address.value, row }
  history.replaceState(history.state, '', hashOfAddress(address.value))
}

/** Starts clean (Shift Alt Home): every filter cleared, any form closed, the front page; drafts stay. */
export function clearFiltersAndSelection(): void {
  for (const where of Object.keys(filters)) {
    delete filters[where]
  }
  openFormName.value = ''
  goTo('front')
}

/** Follows the address, and writes back what of it counts once the data came, until the returned function is called. */
export function followAddress(): () => void {
  const onHashChange = (): void => {
    address.value = parseAddress(location.hash)
    visit.value++
  }
  const stopCleaning = watch(
    [lawBook, reports, address],
    () => {
      const isMatched = isList.value && namesOfRows.value
      const shown = isMatched ? { ...address.value, name: selectedName.value } : address.value
      if (hashOfAddress(shown) !== location.hash) {
        history.replaceState(history.state, '', hashOfAddress(shown))
      }
    },
    { immediate: true }
  )
  window.addEventListener('hashchange', onHashChange)
  return () => {
    stopCleaning()
    window.removeEventListener('hashchange', onHashChange)
  }
}

import type { SiteFacts } from '../../../src/server/siteFacts'
import type { WorkOrTaskName } from '../utils/workNames'
import { computed } from 'vue'
import { fromOldAddress } from '../utils/oldAddress'
import { isTaskName } from '../utils/workNames'
import { isWorkName } from '../utils/workNames'
import { workOrTaskOfName } from '../utils/workNames'
import { questionRowName } from '../utils/questionNames'
import { proposalsOf } from '../utils/lawRows'
import { reactive } from 'vue'
import { reports } from './reportData'
import { ref } from 'vue'
import { inboxRowNames } from '../utils/inboxRows'
import { rosterRowNames } from '../utils/rosterRows'
import { workRowNames } from '../utils/workRows'
import { toError } from '@bemoje/fn/toError'
import { shallowRef } from 'vue'
import { siteFacts } from './siteData'
import { watch } from 'vue'

const PLACES = ['inbox', 'tasks', 'works', 'activity', 'laws', 'reports'] as const
const ADDRESS_NAME_MAX_LENGTH = 400
const CONTROL_CHARACTERS = /\p{Cc}/u
// The history entry a row was shown in, so the back bar goes back to the lists
// by the history.
const SHOWN_ROW_STATE = { shownRow: true } as const

/** A place: the Inbox, Tasks, Works, Activity, Laws, Reports. */
export type Place = (typeof PLACES)[number]

/** What a list is narrowed by: its chip, the words typed after `/`, and a work (Activity). */
export type ListFilter = { chip?: string; words?: string; work?: string }

/**
 * A form the pane shows instead of the selected thing: recording an event, closing or holding a work or a task, starting
 * what waits, a law's.
 */
export type FormName =
  'record' | 'close' | 'hold' | 'start' | 'law-make' | 'law-change' | 'law-repeal' | 'situation'

/** An overlay over the page: the keys, Search or do, or the gate log. */
export type OverlayName = 'keys' | 'search' | 'gate-log'

// A row is of a work or a task in its list: `#/works/w-12/<row>`.
type Address = { readonly place: Place; readonly name: string; readonly row: string }

function isPlace(text: string): text is Place {
  return (PLACES as readonly string[]).includes(text)
}

function decodedOrEmpty(text: string): string {
  try {
    return decodeURIComponent(text)
  } catch (error) {
    if (!(error instanceof URIError)) {
      throw toError(error)
    }
    return ''
  }
}

function isAddressPart(text: string): boolean {
  return text.length <= ADDRESS_NAME_MAX_LENGTH && !CONTROL_CHARACTERS.test(text)
}

// The place, name and row an address says, an old site's too; the Inbox when it
// says none.
function parseAddress(hash: string): Address {
  const [place = '', name = '', row = '', ...more] = fromOldAddress(hash).replace(/^#\/?/, '').split('/')
  if (!isPlace(place) || more.length > 0) {
    return { place: isPlace(place) ? place : 'inbox', name: '', row: '' }
  }
  const [named, shown] = [decodedOrEmpty(name), decodedOrEmpty(row)]
  const isName = isAddressPart(named)
  return { place, name: isName ? named : '', row: isName && named && isAddressPart(shown) ? shown : '' }
}

function hashOfAddress(address: Address): string {
  const name = address.name ? `/${encodeURIComponent(address.name)}` : ''
  const row = address.name && address.row ? `/${encodeURIComponent(address.row)}` : ''
  return `#/${address.place}${name}${row}`
}

// The names a place's rows go by: Q21, an event's id, an agent's id, `w-12`,
// `t-3`, `b-2`, a spec's path, `LAW-4` (and a law proposal's Q19, answered or
// not), a commit's sha.
function rowNamesIn(place: Exclude<Place, 'reports'>, facts: SiteFacts): Set<string> {
  if (place === 'inbox') {
    return new Set(inboxRowNames(facts))
  }
  if (place === 'tasks') {
    return new Set(rosterRowNames(facts, 'task'))
  }
  if (place === 'works') {
    return new Set(rosterRowNames(facts, 'work'))
  }
  if (place === 'activity') {
    const commits = [...facts.works, ...facts.tasks].flatMap((item) => {
      return item.commits.map((commit) => {
        return commit.sha
      })
    })
    return new Set([
      ...facts.events.map((event) => {
        return event.id
      }),
      ...commits,
    ])
  }
  return new Set([
    ...facts.laws.map((law) => {
      return `LAW-${law.number}`
    }),
    ...proposalsOf(facts).map(questionRowName),
  ])
}

// The address as it was read: not yet matched against the site's data.
const address = shallowRef<Address>(parseAddress(location.hash))

/**
 * Where the owner is, as the address says. The place, the selected thing and the row of a work or a task shown in
 * the pane are kept in the address after `#` (`#/inbox/Q21`, `#/works/w-12/subtask-3`, `#/laws/LAW-4`), so a
 * reload and the back button keep them. What the address says is data: a name or a row counts only when the site's
 * data holds it.
 */
export const place = computed<Place>(() => {
  return address.value.place
})

// The names of this place's rows; none before the data they come from is here:
// the reports for Reports, the site's facts for the others.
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
  return siteFacts.value && rowNamesIn(place.value, siteFacts.value)
})

const knownNames = computed(() => {
  return namesOfRows.value ?? new Set<string>()
})

/** The selected thing's name, only when the site's data holds it in this place; none before the data comes. */
export const selectedName = computed(() => {
  return knownNames.value.has(address.value.name) ? address.value.name : ''
})

/** A work's name in Works, or a task's in Tasks, that the data does not hold: closed long ago, or never there. */
export const missingName = computed(() => {
  const { name } = address.value
  const isOfPlace = place.value === 'works' ? isWorkName(name) : place.value === 'tasks' && isTaskName(name)
  return siteFacts.value && isOfPlace && !selectedName.value ? name : ''
})

/** The row of the selected work or task shown in the pane, only when the site's data holds it; none for its lists. */
export const shownRowName = computed(() => {
  const item = siteFacts.value ? workOrTaskOfName(selectedName.value, siteFacts.value) : undefined
  const { row } = address.value
  return item && siteFacts.value && row && workRowNames(item, siteFacts.value).includes(row) ? row : ''
})

/** Each list's filter, by place (inbox, tasks, works, activity, laws). */
export const filters = reactive<Record<string, ListFilter>>({})

/** The form open in the pane; none when the pane shows the selected thing. */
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

/** The address of a place, of a thing of it, and of a row of a work or a task: `#/inbox/Q21`, `#/works/w-12/subtask-3`. */
export function hrefOf(where: Place, name = '', row = ''): string {
  return hashOfAddress({ place: where, name, row })
}

// The list a work or a task is in: Works, Tasks.
function listOf(name: WorkOrTaskName): Place {
  return isTaskName(name) ? 'tasks' : 'works'
}

/** The address of a work or a task in its list, and of a row of it in the pane: `#/works/w-12`, `#/tasks/t-3/<row>`. */
export function hrefOfWorkOrTask(name: WorkOrTaskName, row = ''): string {
  return hrefOf(listOf(name), name, row)
}

/** Whether the address in view names a thing of its place: `#/inbox/Q21`. */
export function addressHasName(): boolean {
  return parseAddress(location.hash).name !== ''
}

/**
 * Whether `hash` says the place, thing and row in view; before the change of address is followed, the one it
 * leaves.
 */
export function isAddressInView(hash: string): boolean {
  return hashOfAddress(parseAddress(hash)) === hashOfAddress(address.value)
}

/** Goes to a place, as a new entry of the history: back comes here again. The place is this one at once. */
export function goTo(where: Place, name = '', row = ''): void {
  address.value = { place: where, name, row }
  location.hash = hashOfAddress(address.value)
}

/** Goes to a work or a task in its list, and to a row of it in the pane. */
export function goToWorkOrTask(name: WorkOrTaskName, row = ''): void {
  goTo(listOf(name), name, row)
}

/** Selects a thing of this place, in the same entry of the history: back goes to the place before, not the row. */
export function selectName(name: string): void {
  address.value = { place: place.value, name, row: '' }
  history.replaceState(history.state, '', hashOfAddress(address.value))
}

/** Shows another row of the selected work or task in the pane, or its lists for none, in the same entry of the history. */
export function selectRow(row: string): void {
  address.value = { ...address.value, row }
  history.replaceState(history.state, '', hashOfAddress(address.value))
}

/** Shows a row of the selected work or task in the pane: from its lists as a new entry of the history, so back shows them again. */
export function showRow(row: string): void {
  if (address.value.row) {
    selectRow(row)
    return
  }
  address.value = { ...address.value, row }
  history.pushState(SHOWN_ROW_STATE, '', hashOfAddress(address.value))
}

/**
 * The lists of the selected work or task again: back by the history when showing the row made the entry, else in
 * it.
 */
export function closeRow(): void {
  const state: unknown = history.state
  const isShownRowEntry = typeof state === 'object' && state !== null && 'shownRow' in state
  if (isShownRowEntry) {
    history.back()
  } else {
    selectRow('')
  }
}

/** Starts clean (Shift Alt Home): every filter and the selection cleared, any form closed, the Inbox; drafts stay. */
export function clearFiltersAndSelection(): void {
  for (const where of Object.keys(filters)) {
    delete filters[where]
  }
  openFormName.value = ''
  goTo('inbox')
}

/** Follows the address, and writes back what of it counts once the data came, until the returned function is called. */
export function followAddress(): () => void {
  const onHashChange = (): void => {
    address.value = parseAddress(location.hash)
  }
  const stopCleaning = watch(
    [siteFacts, reports, place, selectedName, missingName, shownRowName, address],
    () => {
      const shown = namesOfRows.value
        ? { place: place.value, name: selectedName.value || missingName.value, row: shownRowName.value }
        : address.value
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

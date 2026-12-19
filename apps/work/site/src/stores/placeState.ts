/**
 * Where the owner is: the place and the selected thing, kept in the address after `#` (`#/inbox/Q21`, `#/w-12`,
 * `#/t-3`, `#/tasks/t-3`, `#/works/w-12`, `#/activity/<event id>`, `#/laws/LAW-4`) so a reload and the back button keep them; the lists' filters, the form open
 * in the pane, the overlay, and what Shift Alt Home clears. What the address says is data: a place or a name counts only when the site's data holds
 * it.
 */
import type { WorkOrTaskPlace } from '../utils/workNames'
import type { SiteFacts } from '../../../src/server/siteFacts'
import { computed } from 'vue'
import { fromOldAddress } from '../utils/oldAddress'
import { isWorkOrTaskPlace } from '../utils/workNames'
import { workOrTaskOfPlace } from '../utils/workNames'
import { questionRowName } from '../utils/questionNames'
import { proposalsOf } from '../utils/lawRows'
import { reactive } from 'vue'
import { ref } from 'vue'
import { inboxRowNames } from '../utils/inboxRows'
import { rosterRowNames } from '../utils/rosterRows'
import { workRowNames } from '../utils/workRows'
import { toError } from '@bemoje/object/toError'
import { shallowRef } from 'vue'
import { siteFacts } from './siteData'
import { watch } from 'vue'

const FIXED_PLACES = ['inbox', 'tasks', 'works', 'activity', 'laws'] as const
const ADDRESS_NAME_MAX_LENGTH = 400
const CONTROL_CHARACTERS = /\p{Cc}/u

/** A place: the Inbox, Tasks, Works, Activity, Laws, or the page of a work or a task by its number. */
export type Place = (typeof FIXED_PLACES)[number] | WorkOrTaskPlace

/** What a list is narrowed by: its chip, the words typed after `/`, and a work (Activity). */
export type ListFilter = { chip?: string; words?: string; work?: string }

/** A form the pane shows instead of the selected thing: recording an event, closing a work or a task, a law's. */
export type FormName = 'record' | 'close' | 'law-make' | 'law-change' | 'law-repeal' | 'situation'

/** An overlay over the page: the keys, Search or do, or the gate log. */
export type OverlayName = 'keys' | 'search' | 'gate-log'

type Address = { readonly place: Place; readonly name: string }

function isPlace(text: string): text is Place {
  return (FIXED_PLACES as readonly string[]).includes(text) || isWorkOrTaskPlace(text)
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

/** The place and name an address says, an old site's too; the Inbox when it says none. */
function parseAddress(hash: string): Address {
  const [place = '', name = '', ...more] = fromOldAddress(hash).replace(/^#\/?/, '').split('/')
  if (!isPlace(place)) {
    return { place: 'inbox', name: '' }
  }
  const named = more.length === 0 ? decodedOrEmpty(name) : ''
  const isName = named.length <= ADDRESS_NAME_MAX_LENGTH && !CONTROL_CHARACTERS.test(named)
  return { place, name: isName ? named : '' }
}

function hashOfAddress(address: Address): string {
  return address.name ? `#/${address.place}/${encodeURIComponent(address.name)}` : `#/${address.place}`
}

/**
 * The names a place's rows go by: `Q21`, an event's id, an agent's id, `w-12`, `t-3`,
 * `LAW-4` (and a law proposal's `Q19`, answered or not), a commit's sha, `subtask-3`, a paper's path.
 */
function rowNamesIn(place: Place, facts: SiteFacts): Set<string> {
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
  if (place === 'laws') {
    return new Set([
      ...facts.laws.map((law) => {
        return `LAW-${law.number}`
      }),
      ...proposalsOf(facts).map(questionRowName),
    ])
  }
  const item = workOrTaskOfPlace(place, facts)
  const papers = (item?.papers ?? []).map((paper) => {
    return paper.path
  })
  return new Set(item ? [...workRowNames(item, facts), ...papers] : [])
}

/** The address as it was read: not yet matched against the site's data. */
const address = shallowRef<Address>(parseAddress(location.hash))

/** Where the owner is, as the address says: a work or task the site's data does not hold is named still, and its page says so. */
export const place = computed<Place>(() => {
  return address.value.place
})

const knownNames = computed(() => {
  return siteFacts.value ? rowNamesIn(place.value, siteFacts.value) : new Set<string>()
})

/** The selected thing's name, only when the site's data holds it in this place; none before the data comes. */
export const selectedName = computed(() => {
  const { place: named, name } = address.value
  return named === place.value && knownNames.value.has(name) ? name : ''
})

/** Each list's filter, by place (`inbox`, `tasks`, `works`, `activity`, `laws`). */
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

/** The address of a place, and of a thing of it: `#/inbox/Q21`, `#/w-12`. */
export function hrefOf(where: Place, name = ''): string {
  return hashOfAddress({ place: where, name })
}

/** Whether the address in view names a thing of its place: `#/inbox/Q21`. */
export function addressHasName(): boolean {
  return parseAddress(location.hash).name !== ''
}

/** Whether `hash` says the place and thing in view; before a `hashchange` is followed, the one it leaves. */
export function isAddressInView(hash: string): boolean {
  const named = parseAddress(hash)
  return named.place === address.value.place && named.name === address.value.name
}

/** Goes to a place, as a new entry of the history: back comes here again. The place is this one at once. */
export function goTo(where: Place, name = ''): void {
  address.value = { place: where, name }
  location.hash = hashOfAddress({ place: where, name })
}

/** Selects a thing of this place, in the same entry of the history: back goes to the place before, not the row. */
export function selectName(name: string): void {
  address.value = { place: place.value, name }
  history.replaceState(history.state, '', hashOfAddress(address.value))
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
    [siteFacts, place, selectedName, address],
    () => {
      const shown = { place: place.value, name: siteFacts.value ? selectedName.value : address.value.name }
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

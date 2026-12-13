/**
 * Where the owner is: the place and the selected thing, kept in the address after `#` (`#/inbox/Q21`, `#/w-12`,
 * `#/activity/<event id>`, `#/laws/LAW-4`) so a reload and the back button keep them; what Shift Alt Home clears,
 * and the drafts it keeps. What the address says is data: a place or a name counts only when the site's data holds
 * it.
 */
import type { SiteFacts } from '../../../src/server/siteFacts'
import { computed } from 'vue'
import { reactive } from 'vue'
import { ref } from 'vue'
import { shallowRef } from 'vue'
import { site } from './workData'
import { watch } from 'vue'

const FIXED_PLACES = ['inbox', 'activity', 'laws'] as const
const PIECE_PLACE = /^w-[1-9]\d{0,5}$/
const LONGEST_NAME = 400
const CONTROL_CHARACTERS = /\p{Cc}/u
const DRAFTS_STORE = 'work-drafts'

/** A place: the Inbox, Activity, Laws, or a piece's page by its number. */
export type Place = (typeof FIXED_PLACES)[number] | `w-${number}`

/** What a list is narrowed by: its chip and the words typed after `/`. */
export type ListFilter = { chip?: string; words?: string }

type Address = { readonly place: Place; readonly name: string }

function isPlace(text: string): text is Place {
  return (FIXED_PLACES as readonly string[]).includes(text) || PIECE_PLACE.test(text)
}

function decoded(text: string): string {
  try {
    return decodeURIComponent(text)
  } catch {
    return ''
  }
}

/** The place and name an address says; the Inbox when it says none. */
function addressOf(hash: string): Address {
  const [place = '', name = '', ...more] = hash.replace(/^#\/?/, '').split('/')
  if (!isPlace(place)) {
    return { place: 'inbox', name: '' }
  }
  const named = more.length === 0 ? decoded(name) : ''
  const isName = named.length <= LONGEST_NAME && !CONTROL_CHARACTERS.test(named)
  return { place, name: isName ? named : '' }
}

function hashOf(address: Address): string {
  return address.name ? `#/${address.place}/${encodeURIComponent(address.name)}` : `#/${address.place}`
}

function pieceOf(place: Place, facts: SiteFacts): SiteFacts['pieces'][number] | undefined {
  return facts.pieces.find((piece) => {
    return `w-${piece.number}` === place
  })
}

function inboxNames(facts: SiteFacts): string[] {
  const { questions, ...matters } = facts.open
  const agents = [
    ...facts.pieces.flatMap((piece) => {
      return piece.agents
    }),
    ...facts.agentsWithNoPiece,
  ]
  return [
    ...questions.map((question) => {
      return `Q${question.asked.q}`
    }),
    ...Object.values(matters).flatMap((events) => {
      return events.map((event) => {
        return event.id
      })
    }),
    ...agents.map((agent) => {
      return agent.id
    }),
    ...facts.pieces.map((piece) => {
      return `w-${piece.number}`
    }),
    ...(facts.order?.lines ?? []).map((_, index) => {
      return `order-${index + 1}`
    }),
  ]
}

function pieceNames(piece: SiteFacts['pieces'][number], facts: SiteFacts): string[] {
  return [
    ...piece.tasks.map((task) => {
      return `task-${task.n}`
    }),
    ...piece.commits.map((commit) => {
      return commit.sha
    }),
    ...piece.agents.map((agent) => {
      return agent.id
    }),
    ...piece.papers.map((paper) => {
      return paper.path
    }),
    ...facts.events
      .filter((event) => {
        return event.work === piece.handle
      })
      .map((event) => {
        return event.id
      }),
  ]
}

/**
 * The names a place's rows go by: `Q21`, an event's id, an agent's id, `w-12`, `order-3` (the order's third line),
 * `LAW-4`, a commit's sha, `task-3`, a paper's path.
 */
function namesIn(place: Place, facts: SiteFacts): Set<string> {
  if (place === 'inbox') {
    return new Set(inboxNames(facts))
  }
  if (place === 'activity') {
    const commits = facts.pieces.flatMap((piece) => {
      return piece.commits.map((commit) => {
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
    return new Set(
      facts.laws.map((law) => {
        return `LAW-${law.number}`
      })
    )
  }
  const piece = pieceOf(place, facts)
  return new Set(piece ? pieceNames(piece, facts) : [])
}

/** The address as it was read: not yet matched against the site's data. */
const address = shallowRef<Address>(addressOf(location.hash))

/** Where the owner is: a piece the site's data does not hold is the Inbox. */
export const place = computed<Place>(() => {
  const named = address.value.place
  return site.value && !(FIXED_PLACES as readonly string[]).includes(named) && !pieceOf(named, site.value)
    ? 'inbox'
    : named
})

const known = computed(() => {
  return site.value ? namesIn(place.value, site.value) : new Set<string>()
})

/** The selected thing's name, only when the site's data holds it in this place; none before the data comes. */
export const selected = computed(() => {
  const { place: named, name } = address.value
  return named === place.value && known.value.has(name) ? name : ''
})

/**
 * Each list's filter, by place (`inbox`, `activity`, `laws`, `piece`).
 *
 * @public For Task 8 of w-3 (the Inbox), and 12 and 13: their chips and `/`. Take the tag out when one uses it.
 */
export const filters = reactive<Record<string, ListFilter>>({})

/**
 * The form open in the pane: `answer`, `record`, a law's; none when the pane shows the selected thing.
 *
 * @public For Task 9 of w-3 (answering), and 13 and 14. Take the tag out when one uses it.
 */
export const openForm = ref('')

function keptDrafts(): Record<string, string> {
  try {
    const parsed: unknown = JSON.parse(sessionStorage.getItem(DRAFTS_STORE) ?? '{}')
    const entries = typeof parsed === 'object' && parsed !== null ? Object.entries(parsed) : []
    return Object.fromEntries(
      entries.filter(([, text]) => {
        return typeof text === 'string'
      })
    )
  } catch {
    return {}
  }
}

/**
 * What the owner typed in a form and did not send, by what it is for (`answer/Q21`): kept for the session in
 * `sessionStorage`, through a reload and `reset`, which never touches it. A form deletes its own once it is sent.
 *
 * @public For Task 9 of w-3 (answering), and 13 and 14. Take the tag out when one uses it.
 */
export const drafts = reactive<Record<string, string>>(keptDrafts())

watch(drafts, () => {
  try {
    sessionStorage.setItem(DRAFTS_STORE, JSON.stringify(drafts))
  } catch {
    // No storage: the drafts last as long as the page
  }
})

/** The one overlay open over the page: the keys, Search or do (Task 15), Open a piece (Task 14). */
export const overlay = ref<'' | 'keys'>('')

/** The id of a row's element for a name, for `aria-activedescendant` of the list. */
export function rowIdOf(name: string): string {
  return `row-${encodeURIComponent(name)}`
}

/** Goes to a place, as a new entry of the history: back comes here again. */
export function goTo(where: Place, name = ''): void {
  location.hash = hashOf({ place: where, name })
}

/**
 * Selects a thing of this place, in the same entry of the history: back goes to the place before, not the row.
 *
 * @public For Task 8 of w-3 (the Inbox): `j` and `k`. Take the tag out when it uses it.
 */
export function select(name: string): void {
  address.value = { place: place.value, name }
  history.replaceState(history.state, '', hashOf(address.value))
}

/** Starts clean (Shift Alt Home): every filter and the selection cleared, any form closed, the Inbox; drafts stay. */
export function reset(): void {
  for (const where of Object.keys(filters)) {
    delete filters[where]
  }
  openForm.value = ''
  goTo('inbox')
}

/** Follows the address, and writes back what of it counts once the data came, until the returned function is called. */
export function startPlace(): () => void {
  const onHashChange = (): void => {
    address.value = addressOf(location.hash)
  }
  const stopCleaning = watch(
    [site, place, selected, address],
    () => {
      const shown = { place: place.value, name: site.value ? selected.value : address.value.name }
      if (hashOf(shown) !== location.hash) {
        history.replaceState(history.state, '', hashOf(shown))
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

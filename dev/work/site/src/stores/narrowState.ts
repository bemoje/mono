import { addressName } from './placeState'
import { isAddressInView } from './placeState'
import { openFormName } from './placeState'
import { place } from './placeState'
import { ref } from 'vue'
import { watch } from 'vue'

// Must be the stylesheet's own media query for a narrow window
const NARROW_MEDIA_QUERY = '(max-width: 899.98px)'

/**
 * The pane is the screen in view: in a narrow window, below 900 px, the list and the pane are screens of their
 * own. Only the stylesheet decides what narrow is (its media query); the
 * script asks once, when the owner opens a thing, so a window made wide again needs no reload.
 */
export const isPaneOpen = ref(false)

function isNarrow(): boolean {
  return window.matchMedia(NARROW_MEDIA_QUERY).matches
}

// Whether the history entry in view is the pane's, as it says; none when it
// says nothing, as one made by following a link.
function paneStateOfHistoryEntry(): boolean | undefined {
  const state: unknown = history.state
  const isMarked = typeof state === 'object' && state !== null && 'narrowPane' in state
  return isMarked && typeof state.narrowPane === 'boolean' ? state.narrowPane : undefined
}

// Shows the pane as the history entry says, else as the address does.
function showPaneAsHistorySays(): void {
  isPaneOpen.value = paneStateOfHistoryEntry() ?? Boolean(addressName.value)
}

// Back from a pane's entry: in a wide window, to the same thing, nothing would
// change, so it goes back once more.
function onPopState(): void {
  const isUnseen =
    isPaneOpen.value && !isNarrow() && paneStateOfHistoryEntry() === false && isAddressInView(location.hash)
  showPaneAsHistorySays()
  if (isUnseen) {
    history.back()
  }
}

/**
 * Shows the pane of the selected thing as a screen of its own: a row chosen by touch or Enter, a form. This is a
 * step in the history, so the phone's back button, and the Back of the pane, go back to the list with the thing
 * still selected.
 */
export function openPane(): void {
  // The front page and a work's page have no pane: each is one page
  const hasPane = place.value === 'laws' || place.value === 'reports'
  if (!hasPane || !isNarrow() || isPaneOpen.value) {
    return
  }
  history.replaceState({ narrowPane: false }, '')
  history.pushState({ narrowPane: true }, '')
  isPaneOpen.value = true
}

/** Back to the list; the thing stays selected, in the list and in the address. */
export function closePane(): void {
  if (paneStateOfHistoryEntry()) {
    history.back()
  } else {
    isPaneOpen.value = false
  }
}

watch(openFormName, (form) => {
  if (form) {
    openPane()
  }
})

/**
 * Follows the history and the address, until the returned function is called: an address that names a thing,
 * followed as a link or pasted, opens its pane.
 */
export function followNarrowHistory(): () => void {
  showPaneAsHistorySays()
  window.addEventListener('popstate', onPopState)
  window.addEventListener('hashchange', showPaneAsHistorySays)
  return () => {
    window.removeEventListener('popstate', onPopState)
    window.removeEventListener('hashchange', showPaneAsHistorySays)
  }
}

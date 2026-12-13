/**
 * The narrow window, below 900 px: the list and the pane are screens of their own, and `isPaneOpen` says which one
 * shows. Only the stylesheet decides what narrow is (its media query, the same as `NARROW_MEDIA_QUERY`); the script
 * asks once, when the owner opens a thing, so a window made wide again needs no reload.
 *
 * Opening the pane is a step in the history (`history.state.narrowPane`), so the phone's back button, and the Back of
 * the pane, go back to the list with the thing still selected. An address that names a thing, followed as a link or
 * pasted, opens its pane. A pane's entry left in a window made wide again shows nothing new when it is gone back
 * from: that press goes back once more.
 */
import { selectedRow as activitySelectedRow } from './activityState'
import { shownRows as activityShownRows } from './activityState'
import { computed } from 'vue'
import { selectedRow as inboxSelectedRow } from './inboxState'
import { shownRows as inboxShownRows } from './inboxState'
import { isAddressInView } from './placeState'
import { selectedRow as lawSelectedRow } from './lawState'
import { shownRows as lawShownRows } from './lawState'
import { openForm } from './placeState'
import { selectedRow as pieceSelectedRow } from './piecePageState'
import { place } from './placeState'
import { ref } from 'vue'
import { storyRowsInView } from './piecePageState'
import { taskRowsInView } from './piecePageState'
import { watch } from 'vue'

const NARROW_MEDIA_QUERY = '(max-width: 899.98px)'

/** The pane is the screen in view (only while the window is narrow). */
export const isPaneOpen = ref(false)

/** Where Back goes: the name of the list. */
export const listName = computed(() => {
  const names: Record<string, string> = { inbox: 'Inbox', activity: 'Activity', laws: 'Laws' }
  return names[place.value] ?? place.value
})

function positionIn(
  rows: readonly { readonly name: string }[],
  selectedRow: { readonly name: string } | undefined
): { readonly at: number; readonly of: number } | undefined {
  const index = rows.findIndex((row) => {
    return row.name === selectedRow?.name
  })
  return index < 0 ? undefined : { at: index + 1, of: rows.length }
}

/** The selected thing's place in the list as it is filtered now; none when the pane shows no row of it. */
export const position = computed(() => {
  switch (place.value) {
    case 'inbox':
      return positionIn(inboxShownRows.value, inboxSelectedRow.value)
    case 'activity':
      return positionIn(activityShownRows.value, activitySelectedRow.value)
    case 'laws':
      return positionIn(lawShownRows.value, lawSelectedRow.value)
    default:
      return positionIn([...taskRowsInView.value, ...storyRowsInView.value], pieceSelectedRow.value)
  }
})

function isNarrow(): boolean {
  return window.matchMedia(NARROW_MEDIA_QUERY).matches
}

/** The address names a thing of its place: `#/inbox/Q21`. */
function addressNamesThing(): boolean {
  return location.hash.split('/').length > 2
}

/** Whether the history entry in view is the pane's; none when it says nothing, as one made by following a link. */
function isPaneHistoryEntry(): boolean | undefined {
  const state: unknown = history.state
  const isMarked = typeof state === 'object' && state !== null && 'narrowPane' in state
  return isMarked && typeof state.narrowPane === 'boolean' ? state.narrowPane : undefined
}

/** Shows the pane as the history entry says, else as the address does. */
function showPaneAsHistorySays(): void {
  isPaneOpen.value = isPaneHistoryEntry() ?? addressNamesThing()
}

/** Back from a pane's entry: in a wide window, to the same thing, nothing would change, so it goes back once more. */
function onPopState(): void {
  const isUnseen =
    isPaneOpen.value && !isNarrow() && isPaneHistoryEntry() === false && isAddressInView(location.hash)
  showPaneAsHistorySays()
  if (isUnseen) {
    history.back()
  }
}

/** Shows the pane of the selected thing as a screen of its own: a row chosen by touch or Enter, a form. */
export function openPane(): void {
  if (!isNarrow() || isPaneOpen.value) {
    return
  }
  history.replaceState({ narrowPane: false }, '')
  history.pushState({ narrowPane: true }, '')
  isPaneOpen.value = true
}

/** Back to the list; the thing stays selected, in the list and in the address. */
export function closePane(): void {
  if (isPaneHistoryEntry()) {
    history.back()
  } else {
    isPaneOpen.value = false
  }
}

watch(openForm, (form) => {
  if (form) {
    openPane()
  }
})

/** Follows the history and the address, until the returned function is called. */
export function followNarrowHistory(): () => void {
  showPaneAsHistorySays()
  window.addEventListener('popstate', onPopState)
  window.addEventListener('hashchange', showPaneAsHistorySays)
  return () => {
    window.removeEventListener('popstate', onPopState)
    window.removeEventListener('hashchange', showPaneAsHistorySays)
  }
}

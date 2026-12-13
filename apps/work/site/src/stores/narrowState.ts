/**
 * The narrow window, below 900 px: the list and the pane are screens of their own, and `paneOpen` says which one
 * shows. Only the stylesheet decides what narrow is (its media query, the same as `NARROW`); the script asks once,
 * when the owner opens a thing, so a window made wide again needs no reload.
 *
 * Opening the pane is a step in the history (`history.state.narrowPane`), so the phone's back button, and the Back of
 * the pane, go back to the list with the thing still selected. An address that names a thing, followed as a link or
 * pasted, opens its pane. A pane's entry left in a window made wide again shows nothing new when it is gone back
 * from: that press goes back once more.
 */
import { current as activityCurrent } from './activityState'
import { shown as activityShown } from './activityState'
import { computed } from 'vue'
import { current as inboxCurrent } from './inboxState'
import { shown as inboxShown } from './inboxState'
import { isInView } from './placeState'
import { current as lawCurrent } from './lawState'
import { shown as lawShown } from './lawState'
import { openForm } from './placeState'
import { current as pieceCurrent } from './piecePageState'
import { place } from './placeState'
import { ref } from 'vue'
import { story } from './piecePageState'
import { tasks } from './piecePageState'
import { watch } from 'vue'

const NARROW = '(max-width: 899.98px)'

/** The pane is the screen in view (only while the window is narrow). */
export const paneOpen = ref(false)

/** Where Back goes: the name of the list. */
export const listName = computed(() => {
  const names: Record<string, string> = { inbox: 'Inbox', activity: 'Activity', laws: 'Laws' }
  return names[place.value] ?? place.value
})

function positionIn(
  rows: readonly { readonly name: string }[],
  current: { readonly name: string } | undefined
): { readonly at: number; readonly of: number } | undefined {
  const index = rows.findIndex((row) => {
    return row.name === current?.name
  })
  return index < 0 ? undefined : { at: index + 1, of: rows.length }
}

/** The selected thing's place in the list as it is filtered now; none when the pane shows no row of it. */
export const position = computed(() => {
  switch (place.value) {
    case 'inbox':
      return positionIn(inboxShown.value, inboxCurrent.value)
    case 'activity':
      return positionIn(activityShown.value, activityCurrent.value)
    case 'laws':
      return positionIn(lawShown.value, lawCurrent.value)
    default:
      return positionIn([...tasks.value, ...story.value], pieceCurrent.value)
  }
})

function isNarrow(): boolean {
  return window.matchMedia(NARROW).matches
}

/** The address names a thing of its place: `#/inbox/Q21`. */
function namesThing(): boolean {
  return location.hash.split('/').length > 2
}

/** Whether the history entry in view is the pane's; none when it says nothing, as one made by following a link. */
function paneEntry(): boolean | undefined {
  const state: unknown = history.state
  const isMarked = typeof state === 'object' && state !== null && 'narrowPane' in state
  return isMarked && typeof state.narrowPane === 'boolean' ? state.narrowPane : undefined
}

/** Shows the pane as the history entry says, else as the address does. */
function followHistory(): void {
  paneOpen.value = paneEntry() ?? namesThing()
}

/** Back from a pane's entry: in a wide window, to the same thing, nothing would change, so it goes back once more. */
function onPopState(): void {
  const isUnseen = paneOpen.value && !isNarrow() && paneEntry() === false && isInView(location.hash)
  followHistory()
  if (isUnseen) {
    history.back()
  }
}

/** Shows the pane of the selected thing as a screen of its own: a row chosen by touch or Enter, a form. */
export function openPane(): void {
  if (!isNarrow() || paneOpen.value) {
    return
  }
  history.replaceState({ narrowPane: false }, '')
  history.pushState({ narrowPane: true }, '')
  paneOpen.value = true
}

/** Back to the list; the thing stays selected, in the list and in the address. */
export function closePane(): void {
  if (paneEntry()) {
    history.back()
  } else {
    paneOpen.value = false
  }
}

watch(openForm, (form) => {
  if (form) {
    openPane()
  }
})

/** Follows the history and the address, until the returned function is called. */
export function startNarrow(): () => void {
  followHistory()
  window.addEventListener('popstate', onPopState)
  window.addEventListener('hashchange', followHistory)
  return () => {
    window.removeEventListener('popstate', onPopState)
    window.removeEventListener('hashchange', followHistory)
  }
}

/** What the head of the pane says in the narrow window: where Back goes, and the selected thing's place in its list. */
import { selectedRow as activitySelectedRow } from './activityState'
import { shownRows as activityShownRows } from './activityState'
import { computed } from 'vue'
import { selectedRow as inboxSelectedRow } from './inboxState'
import { shownRows as inboxShownRows } from './inboxState'
import { selectedRow as lawSelectedRow } from './lawState'
import { shownRows as lawShownRows } from './lawState'
import { selectedRow as workSelectedRow } from './workPageState'
import { place } from './placeState'
import { storyRowsInView } from './workPageState'
import { subtaskRowsInView } from './workPageState'

/** Where Back goes: the name of the list. */
export const backLabel = computed(() => {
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
export const selectedPosition = computed(() => {
  switch (place.value) {
    case 'inbox':
      return positionIn(inboxShownRows.value, inboxSelectedRow.value)
    case 'activity':
      return positionIn(activityShownRows.value, activitySelectedRow.value)
    case 'laws':
      return positionIn(lawShownRows.value, lawSelectedRow.value)
    default:
      return positionIn([...subtaskRowsInView.value, ...storyRowsInView.value], workSelectedRow.value)
  }
})

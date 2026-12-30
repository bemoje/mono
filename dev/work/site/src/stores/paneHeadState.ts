import type { Place } from './placeState'
import { selectedRow as activitySelectedRow } from './activityState'
import { shownRows as activityShownRows } from './activityState'
import { closePane } from './narrowState'
import { closeRecordForm } from './recordState'
import { computed } from 'vue'
import { goBack } from './workPaneState'
import { selectedRow as inboxSelectedRow } from './inboxState'
import { shownRows as inboxShownRows } from './inboxState'
import { selectedRow as lawSelectedRow } from './lawState'
import { selectedReport } from './reportState'
import { shownRows as reportShownRows } from './reportState'
import { shownRows as lawShownRows } from './lawState'
import { openFormName } from './placeState'
import { place } from './placeState'
import { rowsInView } from './workPaneState'
import { selectedRow as rosterSelectedRow } from './rosterState'
import { shownRow } from './workPaneState'
import { shownRows as rosterShownRows } from './rosterState'
import { waitingInView } from './workPaneState'
import { workInView } from './workPaneState'
import { workOrTaskNameOf } from '../utils/workNames'

const LIST_NAMES: Readonly<Record<Place, string>> = {
  inbox: 'Inbox',
  tasks: 'Tasks',
  works: 'Works',
  activity: 'Activity',
  laws: 'Laws',
  reports: 'Reports',
}

/** The pane shows a row or a form of the work or task in view: the bar goes back to its lists, in a wide window too. */
export const isBackToLists = computed(() => {
  const isThingInView = Boolean(workInView.value ?? waitingInView.value)
  return isThingInView && (Boolean(shownRow.value) || openFormName.value !== '')
})

/** Where Back goes: the work or task, or the name of the list. */
export const backLabel = computed(() => {
  if (!isBackToLists.value) {
    return LIST_NAMES[place.value]
  }
  const item = workInView.value
  return item ? `${workOrTaskNameOf(item)} ${item.title}` : (rosterSelectedRow.value?.title ?? '')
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

/** The shown thing's place in its list as it is filtered now: a row's among its work's; none for a form, which is no row. */
export const selectedPosition = computed(() => {
  if (openFormName.value) {
    return undefined
  }
  if (shownRow.value) {
    return positionIn(rowsInView.value, shownRow.value)
  }
  switch (place.value) {
    case 'inbox':
      return positionIn(inboxShownRows.value, inboxSelectedRow.value)
    case 'activity':
      return positionIn(activityShownRows.value, activitySelectedRow.value)
    case 'laws':
      return positionIn(lawShownRows.value, lawSelectedRow.value)
    case 'reports':
      return positionIn(reportShownRows.value, selectedReport.value)
    default:
      return positionIn(rosterShownRows.value, rosterSelectedRow.value)
  }
})

/** Back one step from the pane: a form closes, a row gives way to its lists, the lists to the list. */
export function goBackFromPane(): void {
  if (isBackToLists.value && openFormName.value === 'record') {
    closeRecordForm()
  } else if (isBackToLists.value && openFormName.value) {
    openFormName.value = ''
  } else if (shownRow.value) {
    goBack()
  } else {
    closePane()
  }
}

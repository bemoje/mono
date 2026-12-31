import { computed } from 'vue'
import { place } from './placeState'
import { selectedRow as lawSelectedRow } from './lawState'
import { selectedReport } from './reportState'
import { shownRows as reportShownRows } from './reportState'
import { shownRows as lawShownRows } from './lawState'
import { openFormName } from './placeState'

function positionIn(
  rows: readonly { readonly name: string }[],
  selectedRow: { readonly name: string } | undefined
): { readonly at: number; readonly of: number } | undefined {
  const index = rows.findIndex((row) => {
    return row.name === selectedRow?.name
  })
  return index < 0 ? undefined : { at: index + 1, of: rows.length }
}

/** Where Back goes: the name of the list. */
export const backLabel = computed(() => {
  return place.value === 'laws' ? 'Laws' : 'Reports'
})

/** The shown thing's place in its list as it is filtered now; none for a form, which is no row. */
export const selectedPosition = computed(() => {
  if (openFormName.value) {
    return undefined
  }
  return place.value === 'laws'
    ? positionIn(lawShownRows.value, lawSelectedRow.value)
    : positionIn(reportShownRows.value, selectedReport.value)
})

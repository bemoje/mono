/** Keeps the selected row of a list in view as it moves: by the name of the row, which is its element's id. */
import { nextTick } from 'vue'
import { rowElementId } from '../stores/placeState'
import { watch } from 'vue'

/** Scrolls the row named by `name` into view each time it changes. */
export function useScrollToRow(name: () => string | undefined): void {
  watch(name, async (selected) => {
    await nextTick()
    document.getElementById(rowElementId(selected ?? ''))?.scrollIntoView({ block: 'nearest' })
  })
}

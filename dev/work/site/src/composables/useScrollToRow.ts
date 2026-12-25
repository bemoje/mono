/** Keeps the selected row of a list in view as it moves: by the id of its element. */
import { nextTick } from 'vue'
import { rowElementId } from '../utils/focusList'
import { watch } from 'vue'

/** Scrolls the row named by `name` into view each time it changes; `idOf` gives its element's id. */
export function useScrollToRow(
  name: () => string | undefined,
  idOf: (name: string) => string = rowElementId
): void {
  watch(name, async (selected) => {
    if (selected === undefined) {
      return
    }
    await nextTick()
    document.getElementById(idOf(selected))?.scrollIntoView({ block: 'nearest' })
  })
}

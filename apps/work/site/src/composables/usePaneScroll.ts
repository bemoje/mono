/**
 * Where the pane is scrolled: from its top for another thing or another row, and back where the lists were when a row
 * shown from them closes. With no earlier position (the row came from an address) the cursor row is scrolled into view.
 */
import { cursorRow } from '../stores/workPaneState'
import { isOnPaneLists } from '../stores/workPaneState'
import { nextTick } from 'vue'
import { rowElementId } from '../utils/focusList'
import { selectedName } from '../stores/placeState'
import { shownRowName } from '../stores/placeState'
import { watch } from 'vue'

/** Scrolls the element `pane` gives as described above, as the selected thing and the row shown change. */
export function usePaneScroll(pane: () => HTMLElement | null): void {
  let listsScrollTop: number | undefined

  function scrollCursorRowIntoView(): void {
    if (isOnPaneLists.value && cursorRow.value) {
      document.getElementById(rowElementId(cursorRow.value.name))?.scrollIntoView({ block: 'nearest' })
    }
  }

  function scrollBackToLists(element: HTMLElement): void {
    if (listsScrollTop === undefined) {
      scrollCursorRowIntoView()
    } else {
      element.scrollTo({ top: listsScrollTop })
    }
  }

  watch([selectedName, shownRowName], async ([name, row], [oldName, oldRow]) => {
    const element = pane()
    if (!element) {
      return
    }
    const isSameThing = name === oldName
    if (isSameThing && oldRow && !row) {
      await nextTick()
      scrollBackToLists(element)
      return
    }
    const isOpeningRowFromLists = isSameThing && !oldRow
    const areListsVisible = element.clientHeight > 0
    if (isOpeningRowFromLists) {
      listsScrollTop = areListsVisible ? element.scrollTop : undefined
    } else if (!isSameThing) {
      listsScrollTop = undefined
    }
    element.scrollTo({ top: 0 })
  })
}

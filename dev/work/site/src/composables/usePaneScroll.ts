import { selectedName } from '../stores/placeState'
import { watch } from 'vue'

/** Scrolls the element `pane` gives to its top as another thing is selected. */
export function usePaneScroll(pane: () => HTMLElement | null): void {
  watch(selectedName, () => {
    pane()?.scrollTo({ top: 0 })
  })
}

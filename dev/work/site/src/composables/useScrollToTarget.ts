import { nextTick } from 'vue'
import { visit } from '../stores/placeState'
import { watch } from 'vue'

/**
 * Scrolls to the element `targetId` gives, and focuses it where it takes the focus, once `isReady` says the page has
 * its data: as the address goes to it, and each time the owner goes there again. Later data scrolls nothing.
 */
export function useScrollToTarget(targetId: () => string, isReady: () => boolean): void {
  watch(
    [targetId, isReady, visit],
    async ([id, ready]) => {
      if (!ready || !id) {
        return
      }
      await nextTick()
      const element = document.getElementById(id)
      element?.scrollIntoView({ block: 'start' })
      element?.focus({ preventScroll: true })
    },
    { immediate: true }
  )
}

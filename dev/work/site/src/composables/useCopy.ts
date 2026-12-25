/** Copying text, with a word for the button to say for a moment afterwards: what was copied, or that it was not. */
import type { Ref } from 'vue'
import { ref } from 'vue'
import { toError } from '@bemoje/object/toError'

const COPIED_MS = 1500
const FAILED_MS = 4000

/**
 * Copies text: `copied` holds it for a moment afterwards, so its button can say so, and `failed` says for a few
 * seconds that the browser refused. A copy that comes meanwhile says its own for as long.
 */
export function useCopy(): {
  copied: Ref<string>
  failed: Ref<boolean>
  copy: (text: string) => Promise<boolean>
} {
  const copied = ref('')
  const failed = ref(false)
  let clearTimer: ReturnType<typeof setTimeout> | undefined
  const sayFor = (said: { readonly copied: string; readonly failed: boolean }, ms: number): void => {
    clearTimeout(clearTimer)
    copied.value = said.copied
    failed.value = said.failed
    clearTimer = setTimeout(() => {
      copied.value = ''
      failed.value = false
    }, ms)
  }
  return {
    copied,
    failed,
    async copy(text) {
      try {
        await navigator.clipboard.writeText(text)
      } catch (error) {
        // The browser refuses with a DOMException: no permission, or the page has no focus
        if (!(error instanceof DOMException)) {
          throw toError(error)
        }
        sayFor({ copied: '', failed: true }, FAILED_MS)
        return false
      }
      sayFor({ copied: text, failed: false }, COPIED_MS)
      return true
    },
  }
}

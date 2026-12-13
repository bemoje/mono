/** Copying text, with a word for the button to say for a moment afterwards. */
import type { Ref } from 'vue'
import { ref } from 'vue'

const COPIED_MS = 1500

/** Copies text; `copied` holds it for a moment afterwards, so its button can say so. */
export function useCopy(): { copied: Ref<string>; copy: (text: string) => Promise<void> } {
  const copied = ref('')
  return {
    copied,
    async copy(text) {
      await navigator.clipboard.writeText(text)
      copied.value = text
      setTimeout(() => {
        copied.value = ''
      }, COPIED_MS)
    },
  }
}

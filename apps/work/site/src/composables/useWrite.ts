/** A write of the owner's, for one form or button: whether it is under way, and why the server refused it. */
import { ApiError } from '../api/workApi'
import type { Ref } from 'vue'
import { markRestarted } from '../stores/siteState'
import { post } from '../api/workApi'
import { ref } from 'vue'
import { refresh } from '../stores/siteState'

export function useWrite(): {
  busy: Ref<boolean>
  error: Ref<string>
  write: (path: string, body: unknown) => Promise<{ answer: unknown } | undefined>
} {
  const busy = ref(false)
  const error = ref('')
  return {
    busy,
    error,
    /** Sends the write; on success asks for the rows at once and gives the server's answer, else keeps its reason. */
    async write(path, body) {
      busy.value = true
      error.value = ''
      try {
        const answer = await post(path, body)
        refresh()
        return { answer }
      } catch (thrown) {
        error.value = thrown instanceof ApiError ? thrown.message : 'the server does not answer'
        if (thrown instanceof ApiError && thrown.isRestarted) {
          markRestarted()
        }
        return undefined
      } finally {
        busy.value = false
      }
    },
  }
}

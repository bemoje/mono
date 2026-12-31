import type { Ref } from 'vue'
import type { ShallowRef } from 'vue'
import type { SiteGateLog } from '../../../src/server/siteTypes'
import { failureWords } from '../api/requestFailure'
import { fetchGateLog } from '../api/siteApi'
import { isRequestFailure } from '../api/requestFailure'
import { onBeforeUnmount } from 'vue'
import { onMounted } from 'vue'
import { ref } from 'vue'
import { shallowRef } from 'vue'
import { toError } from '@bemoje/fn/toError'

const POLL_MS = 500
const TEXT_KEPT_MAX = 100_000

/**
 * Follows the log of one run of a gate while the component is mounted: it asks for what is new after the point it has,
 * a while after each answer. Of a long log it keeps the end. What it has stays when the log is gone.
 */
export function useGateLog(run: number): {
  log: ShallowRef<SiteGateLog | undefined>
  text: Ref<string>
  failure: Ref<string>
} {
  const log = shallowRef<SiteGateLog>()
  const text = ref('')
  const failure = ref('')
  const stopping = new AbortController()
  let timer: ReturnType<typeof setTimeout> | undefined
  let point: string | undefined

  async function look(): Promise<void> {
    try {
      const answer = await fetchGateLog(run, point, stopping.signal)
      log.value = answer
      failure.value = ''
      if (answer.isFound) {
        point = answer.point
        text.value = lastLines((answer.isAnew ? '' : text.value) + answer.text)
      }
      if (isOver(answer)) {
        return
      }
    } catch (thrown) {
      if (stopping.signal.aborted) {
        return
      }
      if (!isRequestFailure(thrown)) {
        throw toError(thrown)
      }
      failure.value = failureWords(thrown)
    }
    timer = setTimeout(() => {
      void look()
    }, POLL_MS)
  }

  onMounted(() => {
    void look()
  })
  onBeforeUnmount(() => {
    stopping.abort()
    clearTimeout(timer)
  })
  return { log, text, failure }
}

// The end of a text, from a whole line
function lastLines(text: string): string {
  if (text.length <= TEXT_KEPT_MAX) {
    return text
  }
  const cut = text.slice(-TEXT_KEPT_MAX)
  return cut.slice(cut.indexOf('\n') + 1)
}

// Whether nothing more comes of the log: it is gone, or the run failed and all
// of it is read
function isOver(answer: SiteGateLog): boolean {
  return !answer.isFound || (answer.outcome === 'failed' && !answer.text)
}

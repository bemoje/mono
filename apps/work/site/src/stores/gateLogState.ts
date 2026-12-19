/**
 * The gate log pane: while it follows, it asks the server for what is new after the point it has, `POLL_MS` after each
 * answer, and stops asking when it is stopped. It keeps the last `TEXT_KEPT_MAX` characters of the log, from a whole
 * line, and drops the front as it grows.
 */
import { failureWords } from '../api/requestFailure'
import { fetchGateLog } from '../api/siteApi'
import { isRequestFailure } from '../api/requestFailure'
import { ref } from 'vue'
import { shallowRef } from 'vue'
import { toError } from '@bemoje/object/toError'
import type { SiteGateLog } from '../../../src/server/siteFacts'

const POLL_MS = 250
const TEXT_KEPT_MAX = 400_000

/** The last answer; none before the first. */
export const gateLog = shallowRef<SiteGateLog>()
/** When the last answer came, in milliseconds since the epoch: how old the log is is counted from it. */
export const answeredAt = ref(0)
/** The text of the log as far as it was read. */
export const gateLogText = ref('')
/** Why the last request failed; empty when it did not. */
export const gateLogFailure = ref('')

function lastLines(text: string): string {
  if (text.length <= TEXT_KEPT_MAX) {
    return text
  }
  const cut = text.slice(-TEXT_KEPT_MAX)
  return cut.slice(cut.indexOf('\n') + 1)
}

/** Follows the newest gate log until the returned function is called. */
export function followGateLog(): () => void {
  const stopping = new AbortController()
  let timer: ReturnType<typeof setTimeout> | undefined
  let point: string | undefined
  gateLog.value = undefined
  gateLogText.value = ''
  gateLogFailure.value = ''

  async function look(): Promise<void> {
    try {
      const answer = await fetchGateLog(point, stopping.signal)
      gateLog.value = answer
      answeredAt.value = Date.now()
      gateLogFailure.value = ''
      point = answer.isFound ? answer.point : undefined
      gateLogText.value = answer.isFound ? lastLines((answer.isAnew ? '' : gateLogText.value) + answer.text) : ''
    } catch (thrown) {
      if (stopping.signal.aborted) {
        return
      }
      if (!isRequestFailure(thrown)) {
        throw toError(thrown)
      }
      gateLogFailure.value = failureWords(thrown)
    }
    timer = setTimeout(() => {
      void look()
    }, POLL_MS)
  }

  void look()
  return () => {
    stopping.abort()
    clearTimeout(timer)
  }
}

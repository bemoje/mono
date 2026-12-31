import { ApiError } from '../api/ApiError'
import type { ConnectionLoss } from '../api/connectionLoss'
import type { ShallowRef } from 'vue'
import { computed } from 'vue'
import { failureWords } from '../api/requestFailure'
import { fetchShell } from '../api/siteApi'
import { isRequestFailure } from '../api/requestFailure'
import { ref } from 'vue'
import { shallowRef } from 'vue'
import { toError } from '@bemoje/fn/toError'

// A running step or gate is counted in seconds
const TICK_MS = 1000

/** The time the ages are counted from: it ticks, so they grow without a fetch. */
export const nowMs = ref(Date.now())
/** Set from the first failed answer until one comes: the site is then not live. */
export const connectionLost = ref<ConnectionLoss>()

function markConnectionLost(thrown: unknown): void {
  if (connectionLost.value?.why === 'restarted') {
    return
  }
  const at = connectionLost.value?.at ?? Date.now()
  const why = thrown instanceof ApiError ? (thrown.isRestarted ? 'restarted' : 'said') : 'gone'
  connectionLost.value = { at, why, said: failureWords(thrown) }
}

/** The server refused the token: it was started again. Nothing loads again until the page does. */
export function markServerRestarted(): void {
  connectionLost.value = {
    at: connectionLost.value?.at ?? Date.now(),
    why: 'restarted',
    said: 'the server was started again',
  }
}

/**
 * An answer of the server, the last one kept when a later one fails. Asked again on demand: one fetch at a time
 * and one more queued, so a burst of changes costs two.
 */
export function keptAnswer<Value>(fetchAnswer: () => Promise<Value>): {
  readonly answer: ShallowRef<Value | undefined>
  readonly refresh: () => void
} {
  const answer = shallowRef<Value>()
  let loadUnderWay: Promise<void> | undefined
  let isQueued = false
  const load = async (): Promise<void> => {
    try {
      answer.value = await fetchAnswer()
      nowMs.value = Date.now()
      connectionLost.value = undefined
    } catch (thrown) {
      if (!isRequestFailure(thrown)) {
        throw toError(thrown)
      }
      markConnectionLost(thrown)
    }
  }
  const refresh = (): void => {
    if (connectionLost.value?.why === 'restarted') {
      return
    }
    if (loadUnderWay) {
      isQueued = true
      return
    }
    loadUnderWay = load().finally(() => {
      loadUnderWay = undefined
      if (isQueued) {
        isQueued = false
        refresh()
      }
    })
  }
  return { answer, refresh }
}

const shellAnswer = keptAnswer(fetchShell)

/** What the top bar and the forms need, on every page. */
export const shell = shellAnswer.answer
/** Asks the server for it again. */
export const refreshShell = shellAnswer.refresh

/** What waits on the owner: questions, law proposals, doubts and breaches. */
export const waitingCount = computed(() => {
  return shell.value?.waitingCount ?? 0
})

/** Whether a law is in doubt: the top bar marks Laws. */
export const hasLawInDoubt = computed(() => {
  return shell.value?.hasLawInDoubt ?? false
})

/** Follows the clock: the time the ages are counted from ticks until the returned function is called. */
export function followClock(): () => void {
  const timer = setInterval(() => {
    nowMs.value = Date.now()
  }, TICK_MS)
  return () => {
    clearInterval(timer)
  }
}

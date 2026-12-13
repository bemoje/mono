/** What the console shows, and its clock: the one store of the console. */
import { ApiError } from '../api/workApi'
import type { SiteFacts } from '../../../src/server/siteFacts'
import { computed } from 'vue'
import { fetchSiteFacts } from '../api/workApi'
import { ref } from 'vue'
import { shallowRef } from 'vue'

const TICK_MS = 10_000

/** Why the console is not live: the server is gone, or it was started again and refuses this page's token. */
export type ConnectionLoss = {
  readonly at: number
  readonly why: 'gone' | 'restarted' | 'said'
  readonly said: string
}

/** The last answer of the server; kept when a later one fails. */
export const site = shallowRef<SiteFacts>()
/** The time the ages are counted from: it ticks, so they grow without a fetch. */
export const now = ref(Date.now())
/** Set from the first failed answer until one comes: the console is then not live. */
export const connectionLost = ref<ConnectionLoss>()

/** What waits on the owner: questions, law proposals, doubts and breaches (not what is put off). */
export const needsYouCount = computed(() => {
  const open = site.value?.open
  return open ? open.questions.length + open.proposals.length + open.doubts.length + open.breaches.length : 0
})

/** Whether a law is in doubt: the top bar marks Laws. */
export const hasLawInDoubt = computed(() => {
  return (site.value?.open.doubts.length ?? 0) > 0
})

let loading: Promise<void> | undefined
let isQueued = false

function markConnectionLost(thrown: unknown): void {
  if (connectionLost.value?.why === 'restarted') {
    return
  }
  const at = connectionLost.value?.at ?? Date.now()
  if (!(thrown instanceof ApiError)) {
    connectionLost.value = { at, why: 'gone', said: 'the server does not answer' }
  } else {
    connectionLost.value = { at, why: thrown.isRestarted ? 'restarted' : 'said', said: thrown.message }
  }
}

async function loadSiteFacts(): Promise<void> {
  try {
    site.value = await fetchSiteFacts()
    now.value = Date.now()
    connectionLost.value = undefined
  } catch (thrown) {
    markConnectionLost(thrown)
  }
}

/** The server refused the token: it was started again. Nothing loads again until the page does. */
export function markServerRestarted(): void {
  connectionLost.value = {
    at: connectionLost.value?.at ?? Date.now(),
    why: 'restarted',
    said: 'the server was started again',
  }
}

/** Asks the server for the facts again: one fetch at a time and one more queued, so a burst of changes costs two. */
export function refreshSiteFacts(): void {
  if (connectionLost.value?.why === 'restarted') {
    return
  }
  if (loading) {
    isQueued = true
    return
  }
  loading = loadSiteFacts().finally(() => {
    loading = undefined
    if (isQueued) {
      isQueued = false
      refreshSiteFacts()
    }
  })
}

/** Starts the clock, until the returned function is called. */
export function startClock(): () => void {
  const timer = setInterval(() => {
    now.value = Date.now()
  }, TICK_MS)
  return () => {
    clearInterval(timer)
  }
}

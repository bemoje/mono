/** What the site shows, and its clock: the one store of the site. */
import { ApiError } from '../api/workApi'
import type { SiteData } from '../../../src/server/siteData'
import { getStatus } from '../api/workApi'
import { ref } from 'vue'
import { shallowRef } from 'vue'

const TICK_MS = 10_000
const RESTARTED = 'The server restarted: load the page again'

/** The rows and all else of the last answer of the server; kept when a later one fails. */
export const data = shallowRef<SiteData>()
/** The time the ages are counted from: it ticks, so they grow without a fetch. */
export const now = ref(Date.now())
/** The width of the window: what decides which columns are shown. */
export const width = ref(window.innerWidth)
/** Why the rows shown are not the newest: the server did not answer, or it was started again. */
export const error = ref('')
/** What the owner is told of a write that was done in part: a law saved whose note was not recorded. */
export const notice = ref('')

let loading: Promise<void> | undefined
let isQueued = false

/** The server refused the token: nothing will load again until the page does. */
export function markRestarted(): void {
  error.value = RESTARTED
}

async function load(): Promise<void> {
  try {
    data.value = await getStatus()
    now.value = Date.now()
    error.value = ''
  } catch (thrown) {
    if (!(thrown instanceof ApiError)) {
      error.value = 'the server does not answer'
    } else if (thrown.isRestarted) {
      markRestarted()
    } else {
      error.value = thrown.message
    }
  }
}

/** Asks the server for the rows again: one fetch at a time and one more queued, so a burst of changes costs two. */
export function refresh(): void {
  if (error.value === RESTARTED) {
    return
  }
  if (loading) {
    isQueued = true
    return
  }
  loading = load().finally(() => {
    loading = undefined
    if (isQueued) {
      isQueued = false
      refresh()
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

/** Follows the width of the window, until the returned function is called. */
export function followWidth(): () => void {
  const onResize = (): void => {
    width.value = window.innerWidth
  }
  window.addEventListener('resize', onResize)
  return () => {
    window.removeEventListener('resize', onResize)
  }
}

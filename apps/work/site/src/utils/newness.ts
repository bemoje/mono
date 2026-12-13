/** The mark "new": what ended since the owner last looked. */
import type { SiteRow } from '../../../src/page/statusPage'

const LOOKED = 'work-status-looked'

function readLooked(): string {
  try {
    return localStorage.getItem(LOOKED) ?? ''
  } catch {
    return ''
  }
}

/** When he last looked, as of the start of this visit: the mark goes by it for the whole of the visit. */
const lookedBefore = readLooked()

function noteLooking(): void {
  try {
    localStorage.setItem(LOOKED, new Date().toISOString())
  } catch {
    // No storage: nothing is marked new
  }
}

/** Notes the time when the page is left or hidden, until the returned function is called. */
export function followLooking(): () => void {
  const onHidden = (): void => {
    if (document.hidden) {
      noteLooking()
    }
  }
  window.addEventListener('pagehide', noteLooking)
  document.addEventListener('visibilitychange', onHidden)
  return () => {
    window.removeEventListener('pagehide', noteLooking)
    document.removeEventListener('visibilitychange', onHidden)
  }
}

/** Whether a row ended since the owner last looked. */
export function isNew(row: SiteRow): boolean {
  return Boolean(row.endedAt && lookedBefore && row.endedAt > lookedBefore)
}

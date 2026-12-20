/**
 * Which works have news for the owner: a work has news when something of it came in (`newsAt`: an event, a commit)
 * after the owner last looked at it in this browser, or when they never have. Looking is a work shown in the pane of
 * Works; it is kept in `localStorage`, so a reload and a new tab keep it.
 */
import type { SiteWork } from '../../../src/server/siteFacts'
import { place } from './placeState'
import { selectedRow } from './rosterState'
import { reactive } from 'vue'
import { readStoredStrings } from '../utils/storage'
import { siteFacts } from './siteData'
import { watch } from 'vue'
import { writeStored } from '../utils/storage'

const LOOKED_STORAGE_KEY = 'work-pieces-looked'

/** When each work was last looked at, by handle. */
const looked = reactive<Record<string, string>>(readStoredStrings('localStorage', LOOKED_STORAGE_KEY))

watch(looked, () => {
  writeStored('localStorage', LOOKED_STORAGE_KEY, JSON.stringify(looked))
})

/** Whether something of the work came in since the owner last looked at it. */
export function hasNews(work: SiteWork): boolean {
  const at = looked[work.handle]
  return at === undefined || work.newsAt > at
}

/** Notes that the owner is looking at a work now. */
function markLooked(handle: string): void {
  looked[handle] = new Date().toISOString()
}

/** A work shown in the pane of Works is looked at: again with every answer of the server, so what comes in meanwhile is seen. */
watch([selectedRow, siteFacts], () => {
  if (place.value === 'works' && selectedRow.value?.item.kind === 'work') {
    markLooked(selectedRow.value.item.handle)
  }
})

/**
 * Which pieces have news for the owner: a piece has news when something of it came in (`newsAt`: an event, a commit)
 * after the owner last looked at it in this browser, or when he never has. Looking is a piece's summary in the Inbox's
 * pane, or its page, shown; it is kept in `localStorage`, so a reload and a new tab keep it.
 */
import type { SitePiece } from '../../../src/server/siteFacts'
import { pieceOfPlace } from '../utils/pieceNames'
import { place } from './placeState'
import { reactive } from 'vue'
import { site } from './siteData'
import { watch } from 'vue'

const LOOKED_STORAGE_KEY = 'work-pieces-looked'

function readStoredLooks(): Record<string, string> {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(LOOKED_STORAGE_KEY) ?? '{}')
    const entries = typeof parsed === 'object' && parsed !== null ? Object.entries(parsed) : []
    return Object.fromEntries(
      entries.filter(([, at]) => {
        return typeof at === 'string'
      })
    )
  } catch {
    return {}
  }
}

/** When each piece was last looked at, by handle. */
const looked = reactive<Record<string, string>>(readStoredLooks())

watch(looked, () => {
  try {
    localStorage.setItem(LOOKED_STORAGE_KEY, JSON.stringify(looked))
  } catch {
    // No storage: what was looked at is forgotten with the page
  }
})

/** Whether something of the piece came in since the owner last looked at it. */
export function hasNews(piece: SitePiece): boolean {
  const at = looked[piece.handle]
  return at === undefined || piece.newsAt > at
}

/** Notes that the owner is looking at a piece now. */
export function markLooked(handle: string): void {
  looked[handle] = new Date().toISOString()
}

/** A piece's page, shown, is looked at: again with every answer of the server, so what comes in meanwhile is seen. */
watch([place, site], () => {
  const piece = site.value ? pieceOfPlace(place.value, site.value) : undefined
  if (piece) {
    markLooked(piece.handle)
  }
})

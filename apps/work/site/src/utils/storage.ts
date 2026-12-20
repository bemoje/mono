/**
 * What the site keeps in the browser's storage, by key. A storage that is blocked or full keeps nothing: what was to
 * be kept then lasts as long as the page.
 */
import { toError } from '@bemoje/object/toError'

/** Which storage: one that lasts (`localStorage`), or one for the session of the tab (`sessionStorage`). */
type StorageKind = 'localStorage' | 'sessionStorage'

/** The text kept by `key`; none when there is none, or the storage is blocked. */
export function readStored(kind: StorageKind, key: string): string | undefined {
  try {
    return window[kind].getItem(key) ?? undefined
  } catch (error) {
    return undefinedForBlocked(error)
  }
}

/** The texts kept by `key`, as one object of names: what is not a text in it is left out, and so is all that is no JSON. */
export function readStoredStrings(kind: StorageKind, key: string): Record<string, string> {
  const kept = readStored(kind, key)
  return kept === undefined ? {} : stringsOf(kept)
}

/** Keeps `text` by `key`; nothing when the storage is blocked or full. */
export function writeStored(kind: StorageKind, key: string, text: string): void {
  try {
    window[kind].setItem(key, text)
  } catch (error) {
    undefinedForBlocked(error)
  }
}

/** Drops what is kept by `key`; nothing when the storage is blocked. */
export function removeStored(kind: StorageKind, key: string): void {
  try {
    window[kind].removeItem(key)
  } catch (error) {
    undefinedForBlocked(error)
  }
}

/** Nothing for a storage that refuses, as the browser says it: a DOMException. Another error is thrown. */
function undefinedForBlocked(error: unknown): undefined {
  if (!(error instanceof DOMException)) {
    throw toError(error)
  }
  return undefined
}

function stringsOf(json: string): Record<string, string> {
  let parsed: unknown
  try {
    parsed = JSON.parse(json)
  } catch (error) {
    if (!(error instanceof SyntaxError)) {
      throw toError(error)
    }
    return {}
  }
  const entries = typeof parsed === 'object' && parsed !== null ? Object.entries(parsed) : []
  return Object.fromEntries(
    entries.filter(([, text]) => {
      return typeof text === 'string'
    })
  )
}

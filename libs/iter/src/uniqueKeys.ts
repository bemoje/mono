import type { AllKeys } from '@bemoje/types/AllKeys'
import type { PlainObject } from './internal/PlainObject'
import { keysOfEach } from './internal/keysOfEach'

/**
 * The keys that any of the objects has, each once, as first seen, typed as the keys of all their types. For an array of plain objects.
 */
export function uniqueKeys<const T extends readonly object[]>(
  objects: T & { [I in keyof T]: PlainObject<T[I]> }
): AllKeys<T>
export function uniqueKeys(collection: object): unknown {
  return Array.from(new Set(keysOfEach('uniqueKeys', uniqueKeys, collection).flat()))
}

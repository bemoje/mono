import type { CommonKeys } from '@bemoje/types/CommonKeys'
import type { PlainObject } from './internal/PlainObject'
import { keysOfEach } from './internal/keysOfEach'

/**
 * The keys that every object has, in the order of the first one, typed as the keys their types share. For an array of plain objects.
 */
export function commonKeys<const T extends readonly object[]>(
  objects: T & { [I in keyof T]: PlainObject<T[I]> }
): CommonKeys<T>
export function commonKeys(collection: object): unknown {
  const [first = [], ...others] = keysOfEach('commonKeys', commonKeys, collection)
  const keySets = others.map((keys) => {
    return new Set(keys)
  })
  return first.filter((key) => {
    return keySets.every((keys) => {
      return keys.has(key)
    })
  })
}

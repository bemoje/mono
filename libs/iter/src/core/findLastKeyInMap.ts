import { findInIterable } from './findInIterable'
import { reverseIterable } from './reverseIterable'

/**
 * The last key whose value the predicate holds for, or `undefined`.
 */
export function findLastKeyInMap<K, V>(
  map: ReadonlyMap<K, V>,
  predicate: (value: V, key: K, map: ReadonlyMap<K, V>) => boolean
): K | undefined {
  const pair = findInIterable(reverseIterable(map), ([key, value]) => {
    return predicate(value, key, map)
  })
  return pair?.[0]
}

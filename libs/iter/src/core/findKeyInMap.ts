import { findInIterable } from './findInIterable'

/**
 * The first key whose value the predicate holds for, or `undefined`.
 */
export function findKeyInMap<K, V>(
  map: ReadonlyMap<K, V>,
  predicate: (value: V, key: K, map: ReadonlyMap<K, V>) => boolean
): K | undefined {
  const pair = findInIterable(map, ([key, value]) => {
    return predicate(value, key, map)
  })
  return pair?.[0]
}

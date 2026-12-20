import { findLastInEntries } from './findLastInEntries'

/**
 * The last value the predicate holds for, or `undefined`. A type guard narrows it.
 */
export function findLastInMap<K, V, S extends V>(
  map: ReadonlyMap<K, V>,
  predicate: (value: V, key: K, map: ReadonlyMap<K, V>) => value is S
): S | undefined
export function findLastInMap<K, V>(
  map: ReadonlyMap<K, V>,
  predicate: (value: V, key: K, map: ReadonlyMap<K, V>) => boolean
): V | undefined
export function findLastInMap<K, V>(
  map: ReadonlyMap<K, V>,
  predicate: (value: V, key: K, map: ReadonlyMap<K, V>) => boolean
): V | undefined {
  return findLastInEntries(map, (value, key) => {
    return predicate(value, key, map)
  })
}

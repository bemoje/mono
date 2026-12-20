import { findInEntries } from './findInEntries'

/**
 * The first value the predicate holds for, or `undefined`. A type guard narrows it.
 */
export function findInMap<K, V, S extends V>(
  map: ReadonlyMap<K, V>,
  predicate: (value: V, key: K, map: ReadonlyMap<K, V>) => value is S
): S | undefined
export function findInMap<K, V>(
  map: ReadonlyMap<K, V>,
  predicate: (value: V, key: K, map: ReadonlyMap<K, V>) => boolean
): V | undefined
export function findInMap<K, V>(
  map: ReadonlyMap<K, V>,
  predicate: (value: V, key: K, map: ReadonlyMap<K, V>) => boolean
): V | undefined {
  return findInEntries(map, (value, key) => {
    return predicate(value, key, map)
  })
}

import { findLastEntries } from './findLastEntries'

/**
 * The last value the predicate holds for, or `undefined`. A type guard narrows it.
 */
export function findLastMap<K, V, S extends V>(
  map: ReadonlyMap<K, V>,
  predicate: (value: V, key: K, map: ReadonlyMap<K, V>) => value is S
): S | undefined
export function findLastMap<K, V>(
  map: ReadonlyMap<K, V>,
  predicate: (value: V, key: K, map: ReadonlyMap<K, V>) => boolean
): V | undefined
export function findLastMap<K, V>(
  map: ReadonlyMap<K, V>,
  predicate: (value: V, key: K, map: ReadonlyMap<K, V>) => boolean
): V | undefined {
  return findLastEntries(map, (value, key) => {
    return predicate(value, key, map)
  })
}

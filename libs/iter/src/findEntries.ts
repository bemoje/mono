import { findIterable } from './findIterable'

/**
 * The first value the predicate holds for, or `undefined`. A type guard narrows it.
 */
export function findEntries<K, V, S extends V>(
  entries: Iterable<readonly [K, V]>,
  predicate: (value: V, key: K, entries: Iterable<readonly [K, V]>) => value is S
): S | undefined
export function findEntries<K, V>(
  entries: Iterable<readonly [K, V]>,
  predicate: (value: V, key: K, entries: Iterable<readonly [K, V]>) => boolean
): V | undefined
export function findEntries<K, V>(
  entries: Iterable<readonly [K, V]>,
  predicate: (value: V, key: K, entries: Iterable<readonly [K, V]>) => boolean
): V | undefined {
  const pair = findIterable(entries, ([key, value]) => {
    return predicate(value, key, entries)
  })
  return pair?.[1]
}

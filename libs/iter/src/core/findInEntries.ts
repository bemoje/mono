import { findInIterable } from './findInIterable'

/**
 * The first value the predicate holds for, or `undefined`. A type guard narrows it.
 */
export function findInEntries<K, V, S extends V>(
  entries: Iterable<readonly [K, V]>,
  predicate: (value: V, key: K, entries: Iterable<readonly [K, V]>) => value is S
): S | undefined
export function findInEntries<K, V>(
  entries: Iterable<readonly [K, V]>,
  predicate: (value: V, key: K, entries: Iterable<readonly [K, V]>) => boolean
): V | undefined
export function findInEntries<K, V>(
  entries: Iterable<readonly [K, V]>,
  predicate: (value: V, key: K, entries: Iterable<readonly [K, V]>) => boolean
): V | undefined {
  const pair = findInIterable(entries, ([key, value]) => {
    return predicate(value, key, entries)
  })
  return pair?.[1]
}

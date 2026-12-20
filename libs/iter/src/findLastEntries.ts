import { findEntries } from './findEntries'
import { pairsOf } from './internal/pairsOf'

/**
 * The last value the predicate holds for, or `undefined`. A type guard narrows it.
 */
export function findLastEntries<K, V, S extends V>(
  entries: Iterable<readonly [K, V]>,
  predicate: (value: V, key: K, entries: Iterable<readonly [K, V]>) => value is S
): S | undefined
export function findLastEntries<K, V>(
  entries: Iterable<readonly [K, V]>,
  predicate: (value: V, key: K, entries: Iterable<readonly [K, V]>) => boolean
): V | undefined
export function findLastEntries<K, V>(
  entries: Iterable<readonly [K, V]>,
  predicate: (value: V, key: K, entries: Iterable<readonly [K, V]>) => boolean
): V | undefined {
  return findEntries(pairsOf(entries).reverse(), (value, key) => {
    return predicate(value, key, entries)
  })
}

import { filterIterable } from './filterIterable'
import { pairsOf } from '../internal/pairsOf'

/**
 * Keeps the pairs whose key the predicate holds for. A type guard narrows the keys.
 */
export function filterEntriesKeys<K, V, K2 extends K>(
  entries: Iterable<readonly [K, V]>,
  predicate: (key: K, value: V, entries: Iterable<readonly [K, V]>) => key is K2
): [K2, V][]
export function filterEntriesKeys<K, V>(
  entries: Iterable<readonly [K, V]>,
  predicate: (key: K, value: V, entries: Iterable<readonly [K, V]>) => boolean
): [K, V][]
export function filterEntriesKeys<K, V>(
  entries: Iterable<readonly [K, V]>,
  predicate: (key: K, value: V, entries: Iterable<readonly [K, V]>) => boolean
): [K, V][] {
  return pairsOf(
    filterIterable(entries, ([key, value]) => {
      return predicate(key, value, entries)
    })
  )
}

import { filterIterable } from './filterIterable'
import { pairsOf } from '../internal/pairsOf'

/**
 * Keeps the pairs whose value the predicate holds for. A type guard narrows the values.
 */
export function filterEntries<K, V, V2 extends V>(
  entries: Iterable<readonly [K, V]>,
  predicate: (value: V, key: K, entries: Iterable<readonly [K, V]>) => value is V2
): [K, V2][]
export function filterEntries<K, V>(
  entries: Iterable<readonly [K, V]>,
  predicate: (value: V, key: K, entries: Iterable<readonly [K, V]>) => boolean
): [K, V][]
export function filterEntries<K, V>(
  entries: Iterable<readonly [K, V]>,
  predicate: (value: V, key: K, entries: Iterable<readonly [K, V]>) => boolean
): [K, V][] {
  return pairsOf(
    filterIterable(entries, ([key, value]) => {
      return predicate(value, key, entries)
    })
  )
}

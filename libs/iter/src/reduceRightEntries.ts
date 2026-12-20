import { pairsOf } from './internal/pairsOf'
import { reduceWith } from './internal/reduceWith'

/**
 * Reduces the values of the pairs, as `Array.prototype.reduceRight`: from the last to the first, and with no first value from the last
 * on; an empty input then throws a `TypeError`.
 */
export function reduceRightEntries<K, V>(
  entries: Iterable<readonly [K, V]>,
  reducer: (accumulator: V, value: V, key: K, entries: Iterable<readonly [K, V]>) => V
): V
export function reduceRightEntries<K, V, R>(
  entries: Iterable<readonly [K, V]>,
  reducer: (accumulator: R, value: V, key: K, entries: Iterable<readonly [K, V]>) => R,
  initial: R
): R
export function reduceRightEntries<K, V, R>(
  entries: Iterable<readonly [K, V]>,
  reducer: (accumulator: R, value: V, key: K, entries: Iterable<readonly [K, V]>) => R,
  ...initial: [] | [R]
): R {
  return reduceWith(
    pairsOf(entries).reverse(),
    (accumulator, value, key) => {
      return reducer(accumulator, value, key, entries)
    },
    initial
  )
}

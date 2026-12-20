import { reduceWith } from './internal/reduceWith'

/**
 * Reduces the values of the pairs, as `Array.prototype.reduce`: with no first value from the first on; an empty input then throws a
 * `TypeError`. A first value of `undefined` is a first value.
 */
export function reduceEntries<K, V>(
  entries: Iterable<readonly [K, V]>,
  reducer: (accumulator: V, value: V, key: K, entries: Iterable<readonly [K, V]>) => V
): V
export function reduceEntries<K, V, R>(
  entries: Iterable<readonly [K, V]>,
  reducer: (accumulator: R, value: V, key: K, entries: Iterable<readonly [K, V]>) => R,
  initial: R
): R
export function reduceEntries<K, V, R>(
  entries: Iterable<readonly [K, V]>,
  reducer: (accumulator: R, value: V, key: K, entries: Iterable<readonly [K, V]>) => R,
  ...initial: [] | [R]
): R {
  return reduceWith(
    entries,
    (accumulator, value, key) => {
      return reducer(accumulator, value, key, entries)
    },
    initial
  )
}

import { pairsOf } from './internal/pairsOf'
import { reduceWith } from './internal/reduceWith'

/**
 * Reduces the values, as `Array.prototype.reduceRight`: from the last to the first, and with no first value from the last
 * on; an empty input then throws a `TypeError`.
 */
export function reduceRightMap<K, V>(
  map: ReadonlyMap<K, V>,
  reducer: (accumulator: V, value: V, key: K, map: ReadonlyMap<K, V>) => V
): V
export function reduceRightMap<K, V, R>(
  map: ReadonlyMap<K, V>,
  reducer: (accumulator: R, value: V, key: K, map: ReadonlyMap<K, V>) => R,
  initial: R
): R
export function reduceRightMap<K, V, R>(
  map: ReadonlyMap<K, V>,
  reducer: (accumulator: R, value: V, key: K, map: ReadonlyMap<K, V>) => R,
  ...initial: [] | [R]
): R {
  return reduceWith(
    pairsOf(map).reverse(),
    (accumulator, value, key) => {
      return reducer(accumulator, value, key, map)
    },
    initial
  )
}

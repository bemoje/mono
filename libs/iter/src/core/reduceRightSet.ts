import { reduceWith } from '../internal/reduceWith'
import { reverseIterable } from './reverseIterable'

/**
 * Reduces the values, as `Array.prototype.reduceRight`: from the last to the first, and with no first value from the last
 * on; an empty input then throws a `TypeError`.
 */
export function reduceRightSet<T>(
  set: ReadonlySet<T>,
  reducer: (accumulator: T, value: T, key: T, set: ReadonlySet<T>) => T
): T
export function reduceRightSet<T, R>(
  set: ReadonlySet<T>,
  reducer: (accumulator: R, value: T, key: T, set: ReadonlySet<T>) => R,
  initial: R
): R
export function reduceRightSet<T, R>(
  set: ReadonlySet<T>,
  reducer: (accumulator: R, value: T, key: T, set: ReadonlySet<T>) => R,
  ...initial: [] | [R]
): R {
  return reduceWith(
    reverseIterable(set.entries()),
    (accumulator, value, key) => {
      return reducer(accumulator, value, key, set)
    },
    initial
  )
}

import { reduceWith } from '../internal/reduceWith'

/**
 * Reduces the values, as `Array.prototype.reduce`: with no first value from the first on; an empty input then throws a
 * `TypeError`. A first value of `undefined` is a first value.
 */
export function reduceSet<T>(
  set: ReadonlySet<T>,
  reducer: (accumulator: T, value: T, key: T, set: ReadonlySet<T>) => T
): T
export function reduceSet<T, R>(
  set: ReadonlySet<T>,
  reducer: (accumulator: R, value: T, key: T, set: ReadonlySet<T>) => R,
  initial: R
): R
export function reduceSet<T, R>(
  set: ReadonlySet<T>,
  reducer: (accumulator: R, value: T, key: T, set: ReadonlySet<T>) => R,
  ...initial: [] | [R]
): R {
  return reduceWith(
    set.entries(),
    (accumulator, value, key) => {
      return reducer(accumulator, value, key, set)
    },
    initial
  )
}

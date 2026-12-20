import { pairsOfObject } from '../internal/pairsOfObject'
import { reduceWith } from '../internal/reduceWith'

/**
 * Reduces the own string-keyed values, as `Array.prototype.reduce`: with no first value from the first on; an empty input then throws a
 * `TypeError`. A first value of `undefined` is a first value.
 */
export function reduceObject<T extends object>(
  object: T,
  reducer: (
    accumulator: T[keyof T & string],
    value: T[keyof T & string],
    key: keyof T & string,
    object: T
  ) => T[keyof T & string]
): T[keyof T & string]
export function reduceObject<T extends object, R>(
  object: T,
  reducer: (accumulator: R, value: T[keyof T & string], key: keyof T & string, object: T) => R,
  initial: R
): R
export function reduceObject<T extends object, R>(
  object: T,
  reducer: (accumulator: R, value: T[keyof T & string], key: keyof T & string, object: T) => R,
  ...initial: [] | [R]
): R {
  return reduceWith(
    pairsOfObject(object),
    (accumulator, value, key) => {
      return reducer(accumulator, value, key, object)
    },
    initial
  )
}

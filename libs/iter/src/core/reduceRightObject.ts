import { pairsOfObject } from '../internal/pairsOfObject'
import { reduceWith } from '../internal/reduceWith'
import { reverseIterable } from './reverseIterable'

/**
 * Reduces the own string-keyed values, as `Array.prototype.reduceRight`: from the last to the first, and with no first value from the last
 * on; an empty input then throws a `TypeError`.
 */
export function reduceRightObject<T extends object>(
  object: T,
  reducer: (
    accumulator: T[keyof T & string],
    value: T[keyof T & string],
    key: keyof T & string,
    object: T
  ) => T[keyof T & string]
): T[keyof T & string]
export function reduceRightObject<T extends object, R>(
  object: T,
  reducer: (accumulator: R, value: T[keyof T & string], key: keyof T & string, object: T) => R,
  initial: R
): R
export function reduceRightObject<T extends object, R>(
  object: T,
  reducer: (accumulator: R, value: T[keyof T & string], key: keyof T & string, object: T) => R,
  ...initial: [] | [R]
): R {
  return reduceWith(
    reverseIterable(pairsOfObject(object)),
    (accumulator, value, key) => {
      return reducer(accumulator, value, key, object)
    },
    initial
  )
}

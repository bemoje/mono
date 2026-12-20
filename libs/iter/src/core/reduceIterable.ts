import { reduceWith } from '../internal/reduceWith'
import enumerate from 'iter-tools/methods/enumerate'

/**
 * Reduces, as `Array.prototype.reduce`: with no first value from the first on; an empty input then throws a
 * `TypeError`. A first value of `undefined` is a first value.
 */
export function reduceIterable<T>(
  iterable: Iterable<T>,
  reducer: (accumulator: T, value: T, index: number) => T
): T
export function reduceIterable<T, R>(
  iterable: Iterable<T>,
  reducer: (accumulator: R, value: T, index: number) => R,
  initial: R
): R
export function reduceIterable<T, R>(
  iterable: Iterable<T>,
  reducer: (accumulator: R, value: T, index: number) => R,
  ...initial: [] | [R]
): R {
  return reduceWith(enumerate(iterable), reducer, initial)
}

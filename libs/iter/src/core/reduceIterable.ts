import type { Callback } from '../internal/Callback'
import { iteratorOf } from '../internal/iteratorOf'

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
export function reduceIterable(
  iterable: Iterable<unknown>,
  ...rest: [reducer: Callback, initial?: unknown]
): unknown {
  const iterator = iteratorOf(iterable)
  // The arguments as they were given: a first value of `undefined` is not the
  // same as none
  return Reflect.apply(iterator.reduce, iterator, rest)
}

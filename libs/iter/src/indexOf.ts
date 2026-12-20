import { indexOfAsyncIterable } from './core/indexOfAsyncIterable'
import { indexOfIterable } from './core/indexOfIterable'

/**
 * The index of the first value that is `===` the value, or `-1`, as `Array.prototype.indexOf`. For an array. `indexOf.iterable` and `indexOf.asyncIterable` take those.
 */
export function indexOf<T>(array: readonly T[], value: T): number {
  return array.indexOf(value)
}
indexOf.iterable = indexOfIterable
indexOf.asyncIterable = indexOfAsyncIterable

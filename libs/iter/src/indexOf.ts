import { KINDS } from './internal/KINDS'
import { indexOfAsyncIterable } from './core/indexOfAsyncIterable'
import { indexOfIterable } from './core/indexOfIterable'
import { kindOf } from './internal/kindOf'

/**
 * The index of the first value that is `===` the value, or `-1`, as `Array.prototype.indexOf`. For an array. It has a form for an iterable and one for an async iterable.
 */
export function indexOf<T>(array: readonly T[], value: T): number
export function indexOf(collection: object, value: unknown): unknown {
  kindOf('indexOf', indexOf, collection, [KINDS.array])
  return (collection as unknown[]).indexOf(value)
}
indexOf.iterable = indexOfIterable
indexOf.asyncIterable = indexOfAsyncIterable

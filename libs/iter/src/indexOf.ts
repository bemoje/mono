import { callForm } from './internal/callForm'
import { indexOfAsyncIterable } from './core/indexOfAsyncIterable'
import { indexOfIterable } from './core/indexOfIterable'

const FORMS = {
  array: (array: unknown[], value: unknown) => {
    return array.indexOf(value)
  },
}

/**
 * The index of the first value that is `===` the value, or `-1`, as `Array.prototype.indexOf`. For an array. `indexOf.iterable` and `indexOf.asyncIterable` take those.
 */
export function indexOf<T>(array: readonly T[], value: T): number
export function indexOf(collection: object, ...rest: unknown[]): unknown {
  return callForm('indexOf', FORMS, collection, rest)
}
indexOf.iterable = indexOfIterable
indexOf.asyncIterable = indexOfAsyncIterable

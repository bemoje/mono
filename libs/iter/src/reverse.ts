import { callForm } from './internal/callForm'
import { reverseAsyncIterable } from './core/reverseAsyncIterable'
import { reverseIterable } from './core/reverseIterable'
import { reverseMap } from './core/reverseMap'
import { reverseObject } from './core/reverseObject'
import { reverseSet } from './core/reverseSet'

const FORMS = {
  array: (array: unknown[]) => {
    return array.toReversed()
  },
  map: reverseMap,
  set: reverseSet,
  object: reverseObject,
}

/**
 * A new collection in the opposite order. For an array, a Map, a Set or a plain object. `reverse.iterable` and `reverse.asyncIterable` take those.
 */
export function reverse<T>(array: readonly T[]): T[]
export function reverse<K, V>(map: ReadonlyMap<K, V>): Map<K, V>
export function reverse<T>(set: ReadonlySet<T>): Set<T>
export function reverse<T extends object>(object: T & { [Symbol.iterator]?: never }): T
export function reverse(collection: object, ...rest: unknown[]): unknown {
  return callForm('reverse', FORMS, collection, rest)
}
reverse.iterable = reverseIterable
reverse.asyncIterable = reverseAsyncIterable

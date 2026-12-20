import { callForm } from './internal/callForm'
import { someInAsyncIterable } from './core/someInAsyncIterable'
import { someInIterable } from './core/someInIterable'
import { someInMap } from './core/someInMap'
import { someInObject } from './core/someInObject'
import { someInSet } from './core/someInSet'

const FORMS = {
  array: (array: unknown[], predicate: never) => {
    return array.some(predicate)
  },
  map: someInMap,
  set: someInSet,
  object: someInObject,
}

/**
 * Whether the predicate holds for any value. For an array, a Map, a Set or a plain object. `some.iterable` and `some.asyncIterable` take those.
 */
export function some<T>(
  array: readonly T[],
  predicate: (value: T, index: number, array: readonly T[]) => boolean
): boolean
export function some<K, V>(
  map: ReadonlyMap<K, V>,
  predicate: (value: V, key: K, map: ReadonlyMap<K, V>) => boolean
): boolean
export function some<T>(
  set: ReadonlySet<T>,
  predicate: (value: T, key: T, set: ReadonlySet<T>) => boolean
): boolean
export function some<T extends object>(
  object: T & { [Symbol.iterator]?: never },
  predicate: (value: T[keyof T & string], key: keyof T & string, object: T) => boolean
): boolean
export function some(collection: object, ...rest: unknown[]): unknown {
  return callForm('some', FORMS, collection, rest)
}
some.iterable = someInIterable
some.asyncIterable = someInAsyncIterable

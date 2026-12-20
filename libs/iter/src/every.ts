import { callForm } from './internal/callForm'
import { everyInAsyncIterable } from './core/everyInAsyncIterable'
import { everyInIterable } from './core/everyInIterable'
import { everyInMap } from './core/everyInMap'
import { everyInObject } from './core/everyInObject'
import { everyInSet } from './core/everyInSet'

const FORMS = {
  array: (array: unknown[], predicate: never) => {
    return array.every(predicate)
  },
  map: everyInMap,
  set: everyInSet,
  object: everyInObject,
}

/**
 * Whether the predicate holds for every value. For an array, a Map, a Set or a plain object. `every.iterable` and `every.asyncIterable` take those.
 */
export function every<T>(
  array: readonly T[],
  predicate: (value: T, index: number, array: readonly T[]) => boolean
): boolean
export function every<K, V>(
  map: ReadonlyMap<K, V>,
  predicate: (value: V, key: K, map: ReadonlyMap<K, V>) => boolean
): boolean
export function every<T>(
  set: ReadonlySet<T>,
  predicate: (value: T, key: T, set: ReadonlySet<T>) => boolean
): boolean
export function every<T extends object>(
  object: T & { [Symbol.iterator]?: never },
  predicate: (value: T[keyof T & string], key: keyof T & string, object: T) => boolean
): boolean
export function every(collection: object, ...rest: unknown[]): unknown {
  return callForm('every', FORMS, collection, rest)
}
every.iterable = everyInIterable
every.asyncIterable = everyInAsyncIterable

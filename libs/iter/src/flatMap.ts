import { arrayOf } from './internal/arrayOf'
import { callForm } from './internal/callForm'
import { flatMapAsyncIterable } from './core/flatMapAsyncIterable'
import { flatMapIterable } from './core/flatMapIterable'
import { flatMapMap } from './core/flatMapMap'
import { flatMapObject } from './core/flatMapObject'
import { flatMapSet } from './core/flatMapSet'

const FORMS = {
  array: (array: unknown[], mapper: (value: unknown, index: number, array: unknown[]) => Iterable<unknown>) => {
    return array.flatMap((value, index) => {
      return arrayOf(mapper(value, index, array))
    })
  },
  map: flatMapMap,
  set: flatMapSet,
  object: flatMapObject,
}

/**
 * A new collection of everything the mapper gives for each value: pairs for a Map and an object. For an array, a Map, a Set or a plain object. `flatMap.iterable` and `flatMap.asyncIterable` take those.
 */
export function flatMap<T, R>(
  array: readonly T[],
  mapper: (value: T, index: number, array: readonly T[]) => Iterable<R>
): R[]
export function flatMap<K, V, K2, V2>(
  map: ReadonlyMap<K, V>,
  mapper: (value: V, key: K, map: ReadonlyMap<K, V>) => Iterable<readonly [K2, V2]>
): Map<K2, V2>
export function flatMap<T, R>(
  set: ReadonlySet<T>,
  mapper: (value: T, key: T, set: ReadonlySet<T>) => Iterable<R>
): Set<R>
export function flatMap<T extends object, K2 extends PropertyKey, V2>(
  object: T & { [Symbol.iterator]?: never },
  mapper: (value: T[keyof T & string], key: keyof T & string, object: T) => Iterable<readonly [K2, V2]>
): { [K in K2]: V2 }
export function flatMap(collection: object, ...rest: unknown[]): unknown {
  return callForm('flatMap', FORMS, collection, rest)
}
flatMap.iterable = flatMapIterable
flatMap.asyncIterable = flatMapAsyncIterable

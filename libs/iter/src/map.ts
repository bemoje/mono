import { callForm } from './internal/callForm'
import { mapAsyncIterable } from './core/mapAsyncIterable'
import { mapIterable } from './core/mapIterable'
import { mapMap } from './core/mapMap'
import { mapObject } from './core/mapObject'
import { mapSet } from './core/mapSet'

const FORMS = {
  array: (array: unknown[], mapper: never) => {
    return array.map(mapper)
  },
  map: mapMap,
  set: mapSet,
  object: mapObject,
}

/**
 * A new collection of the same kind, each value what the mapper gives. For an array, a Map, a Set or a plain object. `map.iterable` and `map.asyncIterable` take those.
 */
export function map<T, R>(array: readonly T[], mapper: (value: T, index: number, array: readonly T[]) => R): R[]
export function map<K, V, R>(
  map: ReadonlyMap<K, V>,
  mapper: (value: V, key: K, map: ReadonlyMap<K, V>) => R
): Map<K, R>
export function map<T, R>(set: ReadonlySet<T>, mapper: (value: T, key: T, set: ReadonlySet<T>) => R): Set<R>
export function map<T extends object, R>(
  object: T & { [Symbol.iterator]?: never },
  mapper: (value: T[keyof T & string], key: keyof T & string, object: T) => R
): { [K in keyof T & string]: R }
export function map(collection: object, ...rest: unknown[]): unknown {
  return callForm('map', FORMS, collection, rest)
}
map.iterable = mapIterable
map.asyncIterable = mapAsyncIterable

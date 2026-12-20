import { callForm } from './internal/callForm'
import { filterAsyncIterable } from './core/filterAsyncIterable'
import { filterIterable } from './core/filterIterable'
import { filterMap } from './core/filterMap'
import { filterObject } from './core/filterObject'
import { filterSet } from './core/filterSet'

const FORMS = {
  array: (array: unknown[], predicate: never) => {
    return array.filter(predicate)
  },
  map: filterMap,
  set: filterSet,
  object: filterObject,
}

/**
 * Keeps what the predicate holds for. A type guard narrows. For an array, a Map, a Set or a plain object. `filter.iterable` and `filter.asyncIterable` take those.
 */
export function filter<T, S extends T>(
  array: readonly T[],
  predicate: (value: T, index: number, array: readonly T[]) => value is S
): S[]
export function filter<T>(
  array: readonly T[],
  predicate: (value: T, index: number, array: readonly T[]) => boolean
): T[]
export function filter<K, V, V2 extends V>(
  map: ReadonlyMap<K, V>,
  predicate: (value: V, key: K, map: ReadonlyMap<K, V>) => value is V2
): Map<K, V2>
export function filter<K, V>(
  map: ReadonlyMap<K, V>,
  predicate: (value: V, key: K, map: ReadonlyMap<K, V>) => boolean
): Map<K, V>
export function filter<T, S extends T>(
  set: ReadonlySet<T>,
  predicate: (value: T, key: T, set: ReadonlySet<T>) => value is S
): Set<S>
export function filter<T>(
  set: ReadonlySet<T>,
  predicate: (value: T, key: T, set: ReadonlySet<T>) => boolean
): Set<T>
export function filter<T extends object, V2 extends T[keyof T & string]>(
  object: T & { [Symbol.iterator]?: never },
  predicate: (value: T[keyof T & string], key: keyof T & string, object: T) => value is V2
): Partial<{ [K in keyof T & string as [T[K] & V2] extends [never] ? never : K]: T[K] & V2 }>
export function filter<T extends object>(
  object: T & { [Symbol.iterator]?: never },
  predicate: (value: T[keyof T & string], key: keyof T & string, object: T) => boolean
): Partial<T>
export function filter(collection: object, ...rest: unknown[]): unknown {
  return callForm('filter', FORMS, collection, rest)
}
filter.iterable = filterIterable
filter.asyncIterable = filterAsyncIterable

import { callForm } from './internal/callForm'
import { findInAsyncIterable } from './core/findInAsyncIterable'
import { findInIterable } from './core/findInIterable'
import { findInMap } from './core/findInMap'
import { findInObject } from './core/findInObject'
import { findInSet } from './core/findInSet'

const FORMS = {
  array: (array: unknown[], predicate: never) => {
    return array.find(predicate)
  },
  map: findInMap,
  set: findInSet,
  object: findInObject,
}

/**
 * The first value the predicate holds for, or `undefined`. A type guard narrows. For an array, a Map, a Set or a plain object. `find.iterable` and `find.asyncIterable` take those.
 */
export function find<T, S extends T>(
  array: readonly T[],
  predicate: (value: T, index: number, array: readonly T[]) => value is S
): S | undefined
export function find<T>(
  array: readonly T[],
  predicate: (value: T, index: number, array: readonly T[]) => boolean
): T | undefined
export function find<K, V, S extends V>(
  map: ReadonlyMap<K, V>,
  predicate: (value: V, key: K, map: ReadonlyMap<K, V>) => value is S
): S | undefined
export function find<K, V>(
  map: ReadonlyMap<K, V>,
  predicate: (value: V, key: K, map: ReadonlyMap<K, V>) => boolean
): V | undefined
export function find<T, S extends T>(
  set: ReadonlySet<T>,
  predicate: (value: T, key: T, set: ReadonlySet<T>) => value is S
): S | undefined
export function find<T>(
  set: ReadonlySet<T>,
  predicate: (value: T, key: T, set: ReadonlySet<T>) => boolean
): T | undefined
export function find<T extends object, S extends T[keyof T & string]>(
  object: T & { [Symbol.iterator]?: never },
  predicate: (value: T[keyof T & string], key: keyof T & string, object: T) => value is S
): S | undefined
export function find<T extends object>(
  object: T & { [Symbol.iterator]?: never },
  predicate: (value: T[keyof T & string], key: keyof T & string, object: T) => boolean
): T[keyof T & string] | undefined
export function find(collection: object, ...rest: unknown[]): unknown {
  return callForm('find', FORMS, collection, rest)
}
find.iterable = findInIterable
find.asyncIterable = findInAsyncIterable

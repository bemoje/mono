import { callForm } from './internal/callForm'
import { findLastInMap } from './core/findLastInMap'
import { findLastInObject } from './core/findLastInObject'
import { findLastInSet } from './core/findLastInSet'

const FORMS = {
  array: (array: unknown[], predicate: never) => {
    return array.findLast(predicate)
  },
  map: findLastInMap,
  set: findLastInSet,
  object: findLastInObject,
}

/**
 * The last value the predicate holds for, or `undefined`. A type guard narrows. For an array, a Map, a Set or a plain object.
 */
export function findLast<T, S extends T>(
  array: readonly T[],
  predicate: (value: T, index: number, array: readonly T[]) => value is S
): S | undefined
export function findLast<T>(
  array: readonly T[],
  predicate: (value: T, index: number, array: readonly T[]) => boolean
): T | undefined
export function findLast<K, V, S extends V>(
  map: ReadonlyMap<K, V>,
  predicate: (value: V, key: K, map: ReadonlyMap<K, V>) => value is S
): S | undefined
export function findLast<K, V>(
  map: ReadonlyMap<K, V>,
  predicate: (value: V, key: K, map: ReadonlyMap<K, V>) => boolean
): V | undefined
export function findLast<T, S extends T>(
  set: ReadonlySet<T>,
  predicate: (value: T, key: T, set: ReadonlySet<T>) => value is S
): S | undefined
export function findLast<T>(
  set: ReadonlySet<T>,
  predicate: (value: T, key: T, set: ReadonlySet<T>) => boolean
): T | undefined
export function findLast<T extends object, S extends T[keyof T & string]>(
  object: T & { [Symbol.iterator]?: never },
  predicate: (value: T[keyof T & string], key: keyof T & string, object: T) => value is S
): S | undefined
export function findLast<T extends object>(
  object: T & { [Symbol.iterator]?: never },
  predicate: (value: T[keyof T & string], key: keyof T & string, object: T) => boolean
): T[keyof T & string] | undefined
export function findLast(collection: object, ...rest: unknown[]): unknown {
  return callForm('findLast', FORMS, collection, rest)
}

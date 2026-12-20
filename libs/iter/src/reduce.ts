import { callForm } from './internal/callForm'
import { reduceAsyncIterable } from './core/reduceAsyncIterable'
import { reduceIterable } from './core/reduceIterable'
import { reduceMap } from './core/reduceMap'
import { reduceObject } from './core/reduceObject'
import { reduceSet } from './core/reduceSet'

const FORMS = {
  array: (array: unknown[], ...rest: never[]): unknown => {
    return Reflect.apply(array.reduce, array, rest)
  },
  map: reduceMap,
  set: reduceSet,
  object: reduceObject,
}

/**
 * Reduces to one value, with a first value or none, as `Array.prototype.reduce`. For an array, a Map, a Set or a plain object. `reduce.iterable` and `reduce.asyncIterable` take those.
 */
export function reduce<T>(
  array: readonly T[],
  reducer: (accumulator: T, value: T, index: number, array: readonly T[]) => T
): T
export function reduce<T, R>(
  array: readonly T[],
  reducer: (accumulator: R, value: T, index: number, array: readonly T[]) => R,
  initial: R
): R
export function reduce<K, V>(
  map: ReadonlyMap<K, V>,
  reducer: (accumulator: V, value: V, key: K, map: ReadonlyMap<K, V>) => V
): V
export function reduce<K, V, R>(
  map: ReadonlyMap<K, V>,
  reducer: (accumulator: R, value: V, key: K, map: ReadonlyMap<K, V>) => R,
  initial: R
): R
export function reduce<T>(
  set: ReadonlySet<T>,
  reducer: (accumulator: T, value: T, key: T, set: ReadonlySet<T>) => T
): T
export function reduce<T, R>(
  set: ReadonlySet<T>,
  reducer: (accumulator: R, value: T, key: T, set: ReadonlySet<T>) => R,
  initial: R
): R
export function reduce<T extends object>(
  object: T & { [Symbol.iterator]?: never },
  reducer: (
    accumulator: T[keyof T & string],
    value: T[keyof T & string],
    key: keyof T & string,
    object: T
  ) => T[keyof T & string]
): T[keyof T & string]
export function reduce<T extends object, R>(
  object: T & { [Symbol.iterator]?: never },
  reducer: (accumulator: R, value: T[keyof T & string], key: keyof T & string, object: T) => R,
  initial: R
): R
export function reduce(collection: object, ...rest: unknown[]): unknown {
  return callForm('reduce', FORMS, collection, rest)
}
reduce.iterable = reduceIterable
reduce.asyncIterable = reduceAsyncIterable

import { callForm } from './internal/callForm'
import { forEachInAsyncIterable } from './core/forEachInAsyncIterable'
import { forEachInIterable } from './core/forEachInIterable'
import { forEachInObject } from './core/forEachInObject'

const FORMS = {
  array: (array: unknown[], callback: never) => {
    array.forEach(callback)
  },
  map: (map: ReadonlyMap<unknown, unknown>, callback: never) => {
    map.forEach(callback)
  },
  set: (set: ReadonlySet<unknown>, callback: never) => {
    set.forEach(callback)
  },
  object: forEachInObject,
}

/**
 * Calls the callback for each value. For an array, a Map, a Set or a plain object. `forEach.iterable` and `forEach.asyncIterable` take those.
 */
export function forEach<T>(
  array: readonly T[],
  callback: (value: T, index: number, array: readonly T[]) => void
): void
export function forEach<K, V>(
  map: ReadonlyMap<K, V>,
  callback: (value: V, key: K, map: ReadonlyMap<K, V>) => void
): void
export function forEach<T>(set: ReadonlySet<T>, callback: (value: T, key: T, set: ReadonlySet<T>) => void): void
export function forEach<T extends object>(
  object: T & { [Symbol.iterator]?: never },
  callback: (value: T[keyof T & string], key: keyof T & string, object: T) => void
): void
export function forEach(collection: object, ...rest: unknown[]): unknown {
  return callForm('forEach', FORMS, collection, rest)
}
forEach.iterable = forEachInIterable
forEach.asyncIterable = forEachInAsyncIterable

import type { Callback } from './internal/Callback'
import { KINDS } from './internal/KINDS'
import { findInAsyncIterable } from './core/findInAsyncIterable'
import { findInIterable } from './core/findInIterable'
import { kindOf } from './internal/kindOf'
import { onPair } from './internal/onPair'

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
export function find(collection: object, predicate: Callback): unknown {
  const kind = kindOf('find', find, collection)
  return kind === KINDS.array
    ? (collection as unknown[]).find(predicate)
    : findInIterable(kind.pairs(collection), onPair(predicate, collection))?.[1]
}
find.iterable = findInIterable
find.asyncIterable = findInAsyncIterable

import type { Callback } from './internal/Callback'
import { KINDS } from './internal/KINDS'
import { findInIterable } from './core/findInIterable'
import { kindOf } from './internal/kindOf'
import { onPair } from './internal/onPair'
import { reverseIterable } from './core/reverseIterable'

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
export function findLast(collection: object, predicate: Callback): unknown {
  const kind = kindOf('findLast', findLast, collection)
  return kind === KINDS.array
    ? (collection as unknown[]).findLast(predicate)
    : findInIterable(reverseIterable(kind.pairs(collection)), onPair(predicate, collection))?.[1]
}

import type { AnyOnly } from './internal/AnyOnly'
import type { Callback } from './internal/Callback'
import type { ObjectKey } from '@bemoje/types/ObjectKey'
import type { ObjectValue } from '@bemoje/types/ObjectValue'
import type { PlainObject } from './internal/PlainObject'
import { KINDS } from './internal/KINDS'
import { findInIterable } from './core/findInIterable'
import { kindOf } from './internal/kindOf'
import { onPair } from './internal/onPair'
import { reverseIterable } from './core/reverseIterable'

/**
 * The last value the predicate holds for, or `undefined`. A type guard narrows. For an array, a Map, a Set or a plain object.
 */
export function findLast<T>(collection: AnyOnly<T>, predicate: Callback): T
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
export function findLast<T extends object, S extends ObjectValue<T>>(
  object: PlainObject<T>,
  predicate: (value: ObjectValue<T>, key: ObjectKey<T>, object: T) => value is S
): S | undefined
export function findLast<T extends object>(
  object: PlainObject<T>,
  predicate: (value: ObjectValue<T>, key: ObjectKey<T>, object: T) => boolean
): ObjectValue<T> | undefined
export function findLast(collection: object, predicate: Callback): unknown {
  const kind = kindOf('findLast', findLast, collection)
  return kind === KINDS.array
    ? (collection as unknown[]).findLast(predicate)
    : findInIterable(reverseIterable(kind.pairs(collection)), onPair(predicate, collection))?.[1]
}

import type { AnyOnly } from './internal/AnyOnly'
import type { Callback } from './internal/Callback'
import type { ObjectKey } from '@bemoje/types/ObjectKey'
import type { ObjectValue } from '@bemoje/types/ObjectValue'
import type { PlainObject } from './internal/PlainObject'
import { KINDS } from './internal/KINDS'
import { findInAsyncIterable } from './core/findInAsyncIterable'
import { findInIterable } from './core/findInIterable'
import { kindOf } from './internal/kindOf'
import { onPair } from './internal/onPair'

/**
 * The first value the predicate holds for, or `undefined`. A type guard narrows. For an array, a Map, a Set or a plain object. It has a form for an iterable and one for an async iterable.
 */
export function find<T>(collection: AnyOnly<T>, predicate: Callback): T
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
export function find<T extends object, S extends ObjectValue<T>>(
  object: PlainObject<T>,
  predicate: (value: ObjectValue<T>, key: ObjectKey<T>, object: T) => value is S
): S | undefined
export function find<T extends object>(
  object: PlainObject<T>,
  predicate: (value: ObjectValue<T>, key: ObjectKey<T>, object: T) => boolean
): ObjectValue<T> | undefined
export function find(collection: object, predicate: Callback): unknown {
  const kind = kindOf('find', find, collection)
  return kind === KINDS.array
    ? (collection as unknown[]).find(predicate)
    : findInIterable(kind.pairs(collection), onPair(predicate, collection))?.[1]
}
find.iterable = findInIterable
find.asyncIterable = findInAsyncIterable

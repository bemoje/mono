import type { AnyOnly } from './internal/AnyOnly'
import type { Callback } from './internal/Callback'
import type { ObjectKey } from '@bemoje/types/ObjectKey'
import type { ObjectValue } from '@bemoje/types/ObjectValue'
import type { PlainObject } from './internal/PlainObject'
import { KINDS } from './internal/KINDS'
import { everyInAsyncIterable } from './core/everyInAsyncIterable'
import { everyInIterable } from './core/everyInIterable'
import { kindOf } from './internal/kindOf'
import { onPair } from './internal/onPair'

/**
 * Whether the predicate holds for every value. For an array, a Map, a Set or a plain object. It has a form for an iterable and one for an async iterable.
 */
export function every<T>(collection: AnyOnly<T>, predicate: Callback): boolean
export function every<T, S extends T>(
  array: T[],
  predicate: (value: T, index: number, array: readonly T[]) => value is S
): array is S[]
export function every<T, S extends T>(
  array: readonly T[],
  predicate: (value: T, index: number, array: readonly T[]) => value is S
): array is readonly S[]
export function every<T>(
  array: readonly T[],
  predicate: (value: T, index: number, array: readonly T[]) => boolean
): boolean
export function every<K, V, S extends V>(
  map: Map<K, V>,
  predicate: (value: V, key: K, map: ReadonlyMap<K, V>) => value is S
): map is Map<K, S>
export function every<K, V, S extends V>(
  map: ReadonlyMap<K, V>,
  predicate: (value: V, key: K, map: ReadonlyMap<K, V>) => value is S
): map is ReadonlyMap<K, S>
export function every<K, V>(
  map: ReadonlyMap<K, V>,
  predicate: (value: V, key: K, map: ReadonlyMap<K, V>) => boolean
): boolean
export function every<T, S extends T>(
  set: Set<T>,
  predicate: (value: T, key: T, set: ReadonlySet<T>) => value is S
): set is Set<S>
export function every<T, S extends T>(
  set: ReadonlySet<T>,
  predicate: (value: T, key: T, set: ReadonlySet<T>) => value is S
): set is ReadonlySet<S>
export function every<T>(
  set: ReadonlySet<T>,
  predicate: (value: T, key: T, set: ReadonlySet<T>) => boolean
): boolean
export function every<T extends object, S extends ObjectValue<T>>(
  object: PlainObject<T>,
  predicate: (value: ObjectValue<T>, key: ObjectKey<T>, object: T) => value is S
): object is PlainObject<T> & { [K in keyof T as Exclude<K, symbol>]: T[K] & S }
export function every<T extends object>(
  object: PlainObject<T>,
  predicate: (value: ObjectValue<T>, key: ObjectKey<T>, object: T) => boolean
): boolean
export function every(collection: object, predicate: Callback): unknown {
  const kind = kindOf('every', every, collection)
  return kind === KINDS.array
    ? (collection as unknown[]).every(predicate)
    : everyInIterable(kind.pairs(collection), onPair(predicate, collection))
}
every.iterable = everyInIterable
every.asyncIterable = everyInAsyncIterable

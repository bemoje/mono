import type { AnyOnly } from './internal/AnyOnly'
import type { Callback } from './internal/Callback'
import type { ObjectKey } from '@bemoje/types/ObjectKey'
import type { ObjectValue } from '@bemoje/types/ObjectValue'
import type { PlainObject } from './internal/PlainObject'
import { KINDS } from './internal/KINDS'
import { kindOf } from './internal/kindOf'
import { reduceAsyncIterable } from './core/reduceAsyncIterable'
import { reduceIterable } from './core/reduceIterable'
import { reduceWith } from './internal/reduceWith'

/**
 * Reduces to one value, with a first value or none, as `Array.prototype.reduce`. For an array, a Map, a Set or a plain object. It has a form for an iterable and one for an async iterable.
 */
export function reduce<T>(collection: AnyOnly<T>, reducer: Callback): T
export function reduce<T, R>(
  collection: AnyOnly<T>,
  reducer: (accumulator: R, value: NoInfer<T>, key: NoInfer<T>, collection: NoInfer<T>) => R,
  initial: R
): R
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
  object: PlainObject<T>,
  reducer: (accumulator: ObjectValue<T>, value: ObjectValue<T>, key: ObjectKey<T>, object: T) => ObjectValue<T>
): ObjectValue<T>
export function reduce<T extends object, R>(
  object: PlainObject<T>,
  reducer: (accumulator: R, value: ObjectValue<T>, key: ObjectKey<T>, object: T) => R,
  initial: R
): R
export function reduce(collection: object, reducer: Callback, ...initial: [] | [unknown]): unknown {
  const kind = kindOf('reduce', reduce, collection)
  if (kind === KINDS.array) {
    return Reflect.apply((collection as unknown[]).reduce, collection, [reducer, ...initial])
  }
  return reduceWith(
    kind.pairs(collection),
    (accumulator, value, key) => {
      return reducer(accumulator, value, key, collection)
    },
    initial
  )
}
reduce.iterable = reduceIterable
reduce.asyncIterable = reduceAsyncIterable

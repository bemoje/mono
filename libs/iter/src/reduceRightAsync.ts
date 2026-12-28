import type { AnyOnly } from './internal/AnyOnly'
import type { Callback } from './internal/Callback'
import type { ObjectKey } from '@bemoje/types/ObjectKey'
import type { ObjectValue } from '@bemoje/types/ObjectValue'
import type { PlainObject } from './internal/PlainObject'
import { kindOf } from './internal/kindOf'
import { reduceWithAsync } from './internal/reduceWithAsync'
import { reverseIterable } from './core/reverseIterable'

/**
 * Reduces to one value from the last to the first with an awaited reducer. For an array, a Map, a Set or a plain object.
 */
export function reduceRightAsync<T>(collection: AnyOnly<T>, reducer: Callback): Promise<T>
export function reduceRightAsync<T, R>(
  collection: AnyOnly<T>,
  reducer: (
    accumulator: R,
    value: NoInfer<T>,
    key: NoInfer<T>,
    collection: NoInfer<T>,
    ctx: { stop: () => void }
    // eslint-disable-next-line @typescript-eslint/max-params
  ) => R | PromiseLike<R>,
  initial: R
): Promise<R>
export function reduceRightAsync<T>(
  array: readonly T[],
  reducer: (
    accumulator: T,
    value: T,
    index: number,
    array: readonly T[],
    ctx: { stop: () => void }
    // eslint-disable-next-line @typescript-eslint/max-params
  ) => T | PromiseLike<T>
): Promise<T>
export function reduceRightAsync<T, R>(
  array: readonly T[],
  reducer: (
    accumulator: R,
    value: T,
    index: number,
    array: readonly T[],
    ctx: { stop: () => void }
    // eslint-disable-next-line @typescript-eslint/max-params
  ) => R | PromiseLike<R>,
  initial: R
): Promise<R>
export function reduceRightAsync<K, V>(
  map: ReadonlyMap<K, V>,
  reducer: (
    accumulator: V,
    value: V,
    key: K,
    map: ReadonlyMap<K, V>,
    ctx: { stop: () => void }
    // eslint-disable-next-line @typescript-eslint/max-params
  ) => V | PromiseLike<V>
): Promise<V>
export function reduceRightAsync<K, V, R>(
  map: ReadonlyMap<K, V>,
  reducer: (
    accumulator: R,
    value: V,
    key: K,
    map: ReadonlyMap<K, V>,
    ctx: { stop: () => void }
    // eslint-disable-next-line @typescript-eslint/max-params
  ) => R | PromiseLike<R>,
  initial: R
): Promise<R>
export function reduceRightAsync<T>(
  set: ReadonlySet<T>,
  // eslint-disable-next-line @typescript-eslint/max-params
  reducer: (accumulator: T, value: T, key: T, set: ReadonlySet<T>, ctx: { stop: () => void }) => T | PromiseLike<T>
): Promise<T>
export function reduceRightAsync<T, R>(
  set: ReadonlySet<T>,
  reducer: (
    accumulator: R,
    value: T,
    key: T,
    set: ReadonlySet<T>,
    ctx: { stop: () => void }
    // eslint-disable-next-line @typescript-eslint/max-params
  ) => R | PromiseLike<R>,
  initial: R
): Promise<R>
export function reduceRightAsync<T extends object>(
  object: PlainObject<T>,
  reducer: (
    accumulator: ObjectValue<T>,
    value: ObjectValue<T>,
    key: ObjectKey<T>,
    object: T,
    ctx: { stop: () => void }
    // eslint-disable-next-line @typescript-eslint/max-params
  ) => ObjectValue<T> | PromiseLike<ObjectValue<T>>
): Promise<ObjectValue<T>>
export function reduceRightAsync<T extends object, R>(
  object: PlainObject<T>,
  reducer: (
    accumulator: R,
    value: ObjectValue<T>,
    key: ObjectKey<T>,
    object: T,
    ctx: { stop: () => void }
    // eslint-disable-next-line @typescript-eslint/max-params
  ) => R | PromiseLike<R>,
  initial: R
): Promise<R>
export async function reduceRightAsync(
  collection: object,
  reducer: Callback,
  ...initial: [] | [unknown]
): Promise<unknown> {
  const kind = kindOf('reduceRightAsync', reduceRightAsync, collection)
  return await reduceWithAsync(
    reverseIterable(kind.pairs(collection)),
    (accumulator, value, key, ctx) => {
      return reducer(accumulator, value, key, collection, ctx)
    },
    initial
  )
}

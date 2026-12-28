import type { Callback } from './internal/Callback'
import { kindOf } from './internal/kindOf'
import { reduceIterableAsync } from './core/reduceIterableAsync'
import { reduceWithAsync } from './internal/reduceWithAsync'

/**
 * Reduces to one value with an awaited reducer, one step after another. For an array, a Map, a Set or a plain object. `reduceAsync.iterable` takes that.
 */
export function reduceAsync<T>(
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
export function reduceAsync<T, R>(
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
export function reduceAsync<K, V>(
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
export function reduceAsync<K, V, R>(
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
export function reduceAsync<T>(
  set: ReadonlySet<T>,
  // eslint-disable-next-line @typescript-eslint/max-params
  reducer: (accumulator: T, value: T, key: T, set: ReadonlySet<T>, ctx: { stop: () => void }) => T | PromiseLike<T>
): Promise<T>
export function reduceAsync<T, R>(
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
export function reduceAsync<T extends object>(
  object: T & { [Symbol.iterator]?: never },
  reducer: (
    accumulator: T[keyof T & string],
    value: T[keyof T & string],
    key: keyof T & string,
    object: T,
    ctx: { stop: () => void }
    // eslint-disable-next-line @typescript-eslint/max-params
  ) => T[keyof T & string] | PromiseLike<T[keyof T & string]>
): Promise<T[keyof T & string]>
export function reduceAsync<T extends object, R>(
  object: T & { [Symbol.iterator]?: never },
  reducer: (
    accumulator: R,
    value: T[keyof T & string],
    key: keyof T & string,
    object: T,
    ctx: { stop: () => void }
    // eslint-disable-next-line @typescript-eslint/max-params
  ) => R | PromiseLike<R>,
  initial: R
): Promise<R>
export async function reduceAsync(
  collection: object,
  reducer: Callback,
  ...initial: [] | [unknown]
): Promise<unknown> {
  const kind = kindOf('reduceAsync', reduceAsync, collection)
  return await reduceWithAsync(
    kind.pairs(collection),
    (accumulator, value, key, ctx) => {
      return reducer(accumulator, value, key, collection, ctx)
    },
    initial
  )
}
reduceAsync.iterable = reduceIterableAsync

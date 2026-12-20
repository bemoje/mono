import { callForm } from './internal/callForm'
import { reduceRightArrayAsync } from './core/reduceRightArrayAsync'
import { reduceRightMapAsync } from './core/reduceRightMapAsync'
import { reduceRightObjectAsync } from './core/reduceRightObjectAsync'
import { reduceRightSetAsync } from './core/reduceRightSetAsync'

const FORMS = {
  array: reduceRightArrayAsync,
  map: reduceRightMapAsync,
  set: reduceRightSetAsync,
  object: reduceRightObjectAsync,
}

/**
 * Reduces to one value from the last to the first with an awaited reducer. For an array, a Map, a Set or a plain object.
 */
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
export function reduceRightAsync<T extends object, R>(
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
export async function reduceRightAsync(collection: object, ...rest: unknown[]): Promise<unknown> {
  return await callForm('reduceRightAsync', FORMS, collection, rest)
}

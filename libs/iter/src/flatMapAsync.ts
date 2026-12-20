import { callForm } from './internal/callForm'
import { flatMapArrayAsync } from './core/flatMapArrayAsync'
import { flatMapIterableAsync } from './core/flatMapIterableAsync'
import { flatMapMapAsync } from './core/flatMapMapAsync'
import { flatMapObjectAsync } from './core/flatMapObjectAsync'
import { flatMapSetAsync } from './core/flatMapSetAsync'

const FORMS = {
  array: flatMapArrayAsync,
  map: flatMapMapAsync,
  set: flatMapSetAsync,
  object: flatMapObjectAsync,
}

/**
 * A new collection of everything the awaited mapper gives for each value: pairs for a Map and an object. For an array, a Map, a Set or a plain object. `flatMapAsync.iterable` takes that.
 */
export function flatMapAsync<T, R>(
  array: readonly T[],
  mapper: (value: T, index: number, array: readonly T[]) => Iterable<R> | PromiseLike<Iterable<R>>,
  options?: { concurrency?: number }
): Promise<R[]>
export function flatMapAsync<K, V, K2, V2>(
  map: ReadonlyMap<K, V>,
  mapper: (
    value: V,
    key: K,
    map: ReadonlyMap<K, V>
  ) => Iterable<readonly [K2, V2]> | PromiseLike<Iterable<readonly [K2, V2]>>,
  options?: { concurrency?: number }
): Promise<Map<K2, V2>>
export function flatMapAsync<T, R>(
  set: ReadonlySet<T>,
  mapper: (value: T, key: T, set: ReadonlySet<T>) => Iterable<R> | PromiseLike<Iterable<R>>,
  options?: { concurrency?: number }
): Promise<Set<R>>
export function flatMapAsync<T extends object, K2 extends PropertyKey, V2>(
  object: T & { [Symbol.iterator]?: never },
  mapper: (
    value: T[keyof T & string],
    key: keyof T & string,
    object: T
  ) => Iterable<readonly [K2, V2]> | PromiseLike<Iterable<readonly [K2, V2]>>,
  options?: { concurrency?: number }
): Promise<{ [K in K2]: V2 }>
export async function flatMapAsync(collection: object, ...rest: unknown[]): Promise<unknown> {
  return await callForm('flatMapAsync', FORMS, collection, rest)
}
flatMapAsync.iterable = flatMapIterableAsync

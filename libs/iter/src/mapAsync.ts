import { callForm } from './internal/callForm'
import { mapArrayAsync } from './core/mapArrayAsync'
import { mapIterableAsync } from './core/mapIterableAsync'
import { mapMapAsync } from './core/mapMapAsync'
import { mapObjectAsync } from './core/mapObjectAsync'
import { mapSetAsync } from './core/mapSetAsync'

const FORMS = {
  array: mapArrayAsync,
  map: mapMapAsync,
  set: mapSetAsync,
  object: mapObjectAsync,
}

/**
 * A new collection of the same kind, each value what the awaited mapper gives. For an array, a Map, a Set or a plain object. `mapAsync.iterable` takes that.
 */
export function mapAsync<T, R>(
  array: readonly T[],
  mapper: (value: T, index: number, array: readonly T[]) => R | PromiseLike<R>,
  options?: { concurrency?: number }
): Promise<R[]>
export function mapAsync<K, V, R>(
  map: ReadonlyMap<K, V>,
  mapper: (value: V, key: K, map: ReadonlyMap<K, V>) => R | PromiseLike<R>,
  options?: { concurrency?: number }
): Promise<Map<K, R>>
export function mapAsync<T, R>(
  set: ReadonlySet<T>,
  mapper: (value: T, key: T, set: ReadonlySet<T>) => R | PromiseLike<R>,
  options?: { concurrency?: number }
): Promise<Set<R>>
export function mapAsync<T extends object, R>(
  object: T & { [Symbol.iterator]?: never },
  mapper: (value: T[keyof T & string], key: keyof T & string, object: T) => R | PromiseLike<R>,
  options?: { concurrency?: number }
): Promise<{ [K in keyof T & string]: R }>
export async function mapAsync(collection: object, ...rest: unknown[]): Promise<unknown> {
  return await callForm('mapAsync', FORMS, collection, rest)
}
mapAsync.iterable = mapIterableAsync

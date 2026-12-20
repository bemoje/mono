import { callForm } from './internal/callForm'
import { findLastInArrayAsync } from './core/findLastInArrayAsync'
import { findLastInMapAsync } from './core/findLastInMapAsync'
import { findLastInObjectAsync } from './core/findLastInObjectAsync'
import { findLastInSetAsync } from './core/findLastInSetAsync'

const FORMS = {
  array: findLastInArrayAsync,
  map: findLastInMapAsync,
  set: findLastInSetAsync,
  object: findLastInObjectAsync,
}

/**
 * The last value the awaited predicate holds for, or `undefined`. For an array, a Map, a Set or a plain object.
 */
export function findLastAsync<T>(
  array: readonly T[],
  predicate: (value: T, index: number, array: readonly T[]) => boolean | PromiseLike<boolean>,
  options?: { concurrency?: number }
): Promise<T | undefined>
export function findLastAsync<K, V>(
  map: ReadonlyMap<K, V>,
  predicate: (value: V, key: K, map: ReadonlyMap<K, V>) => boolean | PromiseLike<boolean>,
  options?: { concurrency?: number }
): Promise<V | undefined>
export function findLastAsync<T>(
  set: ReadonlySet<T>,
  predicate: (value: T, key: T, set: ReadonlySet<T>) => boolean | PromiseLike<boolean>,
  options?: { concurrency?: number }
): Promise<T | undefined>
export function findLastAsync<T extends object>(
  object: T & { [Symbol.iterator]?: never },
  predicate: (value: T[keyof T & string], key: keyof T & string, object: T) => boolean | PromiseLike<boolean>,
  options?: { concurrency?: number }
): Promise<T[keyof T & string] | undefined>
export async function findLastAsync(collection: object, ...rest: unknown[]): Promise<unknown> {
  return await callForm('findLastAsync', FORMS, collection, rest)
}

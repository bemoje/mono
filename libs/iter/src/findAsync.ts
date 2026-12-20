import { callForm } from './internal/callForm'
import { findInArrayAsync } from './core/findInArrayAsync'
import { findInIterableAsync } from './core/findInIterableAsync'
import { findInMapAsync } from './core/findInMapAsync'
import { findInObjectAsync } from './core/findInObjectAsync'
import { findInSetAsync } from './core/findInSetAsync'

const FORMS = {
  array: findInArrayAsync,
  map: findInMapAsync,
  set: findInSetAsync,
  object: findInObjectAsync,
}

/**
 * The first value the awaited predicate holds for, or `undefined`. For an array, a Map, a Set or a plain object. `findAsync.iterable` takes that.
 */
export function findAsync<T>(
  array: readonly T[],
  predicate: (value: T, index: number, array: readonly T[]) => boolean | PromiseLike<boolean>,
  options?: { concurrency?: number }
): Promise<T | undefined>
export function findAsync<K, V>(
  map: ReadonlyMap<K, V>,
  predicate: (value: V, key: K, map: ReadonlyMap<K, V>) => boolean | PromiseLike<boolean>,
  options?: { concurrency?: number }
): Promise<V | undefined>
export function findAsync<T>(
  set: ReadonlySet<T>,
  predicate: (value: T, key: T, set: ReadonlySet<T>) => boolean | PromiseLike<boolean>,
  options?: { concurrency?: number }
): Promise<T | undefined>
export function findAsync<T extends object>(
  object: T & { [Symbol.iterator]?: never },
  predicate: (value: T[keyof T & string], key: keyof T & string, object: T) => boolean | PromiseLike<boolean>,
  options?: { concurrency?: number }
): Promise<T[keyof T & string] | undefined>
export async function findAsync(collection: object, ...rest: unknown[]): Promise<unknown> {
  return await callForm('findAsync', FORMS, collection, rest)
}
findAsync.iterable = findInIterableAsync

import { callForm } from './internal/callForm'
import { someInArrayAsync } from './core/someInArrayAsync'
import { someInIterableAsync } from './core/someInIterableAsync'
import { someInMapAsync } from './core/someInMapAsync'
import { someInObjectAsync } from './core/someInObjectAsync'
import { someInSetAsync } from './core/someInSetAsync'

const FORMS = {
  array: someInArrayAsync,
  map: someInMapAsync,
  set: someInSetAsync,
  object: someInObjectAsync,
}

/**
 * Whether the awaited predicate holds for any value. For an array, a Map, a Set or a plain object. `someAsync.iterable` takes that.
 */
export function someAsync<T>(
  array: readonly T[],
  predicate: (value: T, index: number, array: readonly T[]) => boolean | PromiseLike<boolean>,
  options?: { concurrency?: number }
): Promise<boolean>
export function someAsync<K, V>(
  map: ReadonlyMap<K, V>,
  predicate: (value: V, key: K, map: ReadonlyMap<K, V>) => boolean | PromiseLike<boolean>,
  options?: { concurrency?: number }
): Promise<boolean>
export function someAsync<T>(
  set: ReadonlySet<T>,
  predicate: (value: T, key: T, set: ReadonlySet<T>) => boolean | PromiseLike<boolean>,
  options?: { concurrency?: number }
): Promise<boolean>
export function someAsync<T extends object>(
  object: T & { [Symbol.iterator]?: never },
  predicate: (value: T[keyof T & string], key: keyof T & string, object: T) => boolean | PromiseLike<boolean>,
  options?: { concurrency?: number }
): Promise<boolean>
export async function someAsync(collection: object, ...rest: unknown[]): Promise<unknown> {
  return await callForm('someAsync', FORMS, collection, rest)
}
someAsync.iterable = someInIterableAsync

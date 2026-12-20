import { callForm } from './internal/callForm'
import { everyInArrayAsync } from './core/everyInArrayAsync'
import { everyInIterableAsync } from './core/everyInIterableAsync'
import { everyInMapAsync } from './core/everyInMapAsync'
import { everyInObjectAsync } from './core/everyInObjectAsync'
import { everyInSetAsync } from './core/everyInSetAsync'

const FORMS = {
  array: everyInArrayAsync,
  map: everyInMapAsync,
  set: everyInSetAsync,
  object: everyInObjectAsync,
}

/**
 * Whether the awaited predicate holds for every value. For an array, a Map, a Set or a plain object. `everyAsync.iterable` takes that.
 */
export function everyAsync<T>(
  array: readonly T[],
  predicate: (value: T, index: number, array: readonly T[]) => boolean | PromiseLike<boolean>,
  options?: { concurrency?: number }
): Promise<boolean>
export function everyAsync<K, V>(
  map: ReadonlyMap<K, V>,
  predicate: (value: V, key: K, map: ReadonlyMap<K, V>) => boolean | PromiseLike<boolean>,
  options?: { concurrency?: number }
): Promise<boolean>
export function everyAsync<T>(
  set: ReadonlySet<T>,
  predicate: (value: T, key: T, set: ReadonlySet<T>) => boolean | PromiseLike<boolean>,
  options?: { concurrency?: number }
): Promise<boolean>
export function everyAsync<T extends object>(
  object: T & { [Symbol.iterator]?: never },
  predicate: (value: T[keyof T & string], key: keyof T & string, object: T) => boolean | PromiseLike<boolean>,
  options?: { concurrency?: number }
): Promise<boolean>
export async function everyAsync(collection: object, ...rest: unknown[]): Promise<unknown> {
  return await callForm('everyAsync', FORMS, collection, rest)
}
everyAsync.iterable = everyInIterableAsync

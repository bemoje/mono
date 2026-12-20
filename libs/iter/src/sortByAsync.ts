import { callForm } from './internal/callForm'
import { sortArrayByAsync } from './core/sortArrayByAsync'
import { sortIterableByAsync } from './core/sortIterableByAsync'
import { sortMapByAsync } from './core/sortMapByAsync'
import { sortObjectByAsync } from './core/sortObjectByAsync'
import { sortSetByAsync } from './core/sortSetByAsync'

const FORMS = {
  array: sortArrayByAsync,
  map: sortMapByAsync,
  set: sortSetByAsync,
  object: sortObjectByAsync,
}

/**
 * A new collection in the order of what the awaited selector gives for each value. For an array, a Map, a Set or a plain object. `sortByAsync.iterable` takes that.
 */
export function sortByAsync<T>(
  array: readonly T[],
  rank: (
    value: T,
    index: number,
    array: readonly T[]
  ) => number | string | bigint | Date | PromiseLike<number | string | bigint | Date>,
  options?: { concurrency?: number }
): Promise<T[]>
export function sortByAsync<K, V>(
  map: ReadonlyMap<K, V>,
  rank: (
    value: V,
    key: K,
    map: ReadonlyMap<K, V>
  ) => number | string | bigint | Date | PromiseLike<number | string | bigint | Date>,
  options?: { concurrency?: number }
): Promise<Map<K, V>>
export function sortByAsync<T>(
  set: ReadonlySet<T>,
  rank: (
    value: T,
    key: T,
    set: ReadonlySet<T>
  ) => number | string | bigint | Date | PromiseLike<number | string | bigint | Date>,
  options?: { concurrency?: number }
): Promise<Set<T>>
export function sortByAsync<T extends object>(
  object: T & { [Symbol.iterator]?: never },
  rank: (
    value: T[keyof T & string],
    key: keyof T & string,
    object: T
  ) => number | string | bigint | Date | PromiseLike<number | string | bigint | Date>,
  options?: { concurrency?: number }
): Promise<T>
export async function sortByAsync(collection: object, ...rest: unknown[]): Promise<unknown> {
  return await callForm('sortByAsync', FORMS, collection, rest)
}
sortByAsync.iterable = sortIterableByAsync

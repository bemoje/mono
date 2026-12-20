import { callForm } from './internal/callForm'
import { filterArrayAsync } from './core/filterArrayAsync'
import { filterIterableAsync } from './core/filterIterableAsync'
import { filterMapAsync } from './core/filterMapAsync'
import { filterObjectAsync } from './core/filterObjectAsync'
import { filterSetAsync } from './core/filterSetAsync'

const FORMS = {
  array: filterArrayAsync,
  map: filterMapAsync,
  set: filterSetAsync,
  object: filterObjectAsync,
}

/**
 * Keeps what the awaited predicate holds for, in the order of the input. For an array, a Map, a Set or a plain object. `filterAsync.iterable` takes that.
 */
export function filterAsync<T>(
  array: readonly T[],
  predicate: (
    value: T,
    index: number,
    array: readonly T[],
    ctx: { stop: () => void }
  ) => boolean | PromiseLike<boolean>,
  options?: { concurrency?: number }
): Promise<T[]>
export function filterAsync<K, V>(
  map: ReadonlyMap<K, V>,
  predicate: (
    value: V,
    key: K,
    map: ReadonlyMap<K, V>,
    ctx: { stop: () => void }
  ) => boolean | PromiseLike<boolean>,
  options?: { concurrency?: number }
): Promise<Map<K, V>>
export function filterAsync<T>(
  set: ReadonlySet<T>,
  predicate: (value: T, key: T, set: ReadonlySet<T>, ctx: { stop: () => void }) => boolean | PromiseLike<boolean>,
  options?: { concurrency?: number }
): Promise<Set<T>>
export function filterAsync<T extends object>(
  object: T & { [Symbol.iterator]?: never },
  predicate: (
    value: T[keyof T & string],
    key: keyof T & string,
    object: T,
    ctx: { stop: () => void }
  ) => boolean | PromiseLike<boolean>,
  options?: { concurrency?: number }
): Promise<Partial<T>>
export async function filterAsync(collection: object, ...rest: unknown[]): Promise<unknown> {
  return await callForm('filterAsync', FORMS, collection, rest)
}
filterAsync.iterable = filterIterableAsync

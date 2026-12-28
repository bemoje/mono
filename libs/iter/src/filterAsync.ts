import type { Callback } from './internal/Callback'
import { KINDS } from './internal/KINDS'
import { filterArrayAsync } from './core/filterArrayAsync'
import { filterIterableAsync } from './core/filterIterableAsync'
import { kindOf } from './internal/kindOf'
import { onPair } from './internal/onPair'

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
export async function filterAsync(
  collection: object,
  predicate: Callback,
  options?: { concurrency?: number }
): Promise<unknown> {
  const kind = kindOf('filterAsync', filterAsync, collection)
  if (kind === KINDS.array) {
    return await filterArrayAsync(collection as unknown[], predicate, options)
  }
  const pairs = await filterArrayAsync(Array.from(kind.pairs(collection)), onPair(predicate, collection), options)
  return kind.of(pairs)
}
filterAsync.iterable = filterIterableAsync

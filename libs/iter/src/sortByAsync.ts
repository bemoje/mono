import type { AsyncSortOptions } from './internal/AsyncSortOptions'
import type { RankOf } from './internal/RankOf'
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
 * A new collection in the order of what the awaited selector gives for each value, the ranks compared as the options say: with no method by their strings, as `toSorted` does, or `numeric`, `natural`, `locale`, each `descending` or not. For an array, a Map, a Set or a plain object. `sortByAsync.iterable` takes that.
 */
export function sortByAsync<T, const Options extends AsyncSortOptions = AsyncSortOptions>(
  array: readonly T[],
  rank: (value: T, index: number, array: readonly T[]) => RankOf<Options> | PromiseLike<RankOf<Options>>,
  options?: Options
): Promise<T[]>
export function sortByAsync<K, V, const Options extends AsyncSortOptions = AsyncSortOptions>(
  map: ReadonlyMap<K, V>,
  rank: (value: V, key: K, map: ReadonlyMap<K, V>) => RankOf<Options> | PromiseLike<RankOf<Options>>,
  options?: Options
): Promise<Map<K, V>>
export function sortByAsync<T, const Options extends AsyncSortOptions = AsyncSortOptions>(
  set: ReadonlySet<T>,
  rank: (value: T, key: T, set: ReadonlySet<T>) => RankOf<Options> | PromiseLike<RankOf<Options>>,
  options?: Options
): Promise<Set<T>>
export function sortByAsync<T extends object, const Options extends AsyncSortOptions = AsyncSortOptions>(
  object: T & { [Symbol.iterator]?: never },
  rank: (
    value: T[keyof T & string],
    key: keyof T & string,
    object: T
  ) => RankOf<Options> | PromiseLike<RankOf<Options>>,
  options?: Options
): Promise<T>
export async function sortByAsync(collection: object, ...rest: unknown[]): Promise<unknown> {
  return await callForm(sortByAsync, FORMS, collection, rest)
}
sortByAsync.iterable = sortIterableByAsync

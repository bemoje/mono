import type { AnyOnly } from './internal/AnyOnly'
import type { AsyncSortOptions } from './types/AsyncSortOptions'
import type { Callback } from './internal/Callback'
import type { NoMethod } from './internal/NoMethod'
import type { ObjectKey } from '@bemoje/types/ObjectKey'
import type { ObjectValue } from '@bemoje/types/ObjectValue'
import type { PlainObject } from './internal/PlainObject'
import type { RankOf } from './types/RankOf'
import type { WithoutSymbolKeys } from './internal/WithoutSymbolKeys'
import { KINDS } from './internal/KINDS'
import { kindOf } from './internal/kindOf'
import { onPair } from './internal/onPair'
import { sortArrayByAsync } from './core/sortArrayByAsync'
import { sortIterableByAsync } from './core/sortIterableByAsync'

/**
 * A new collection in the order of what the awaited selector gives for each value, the ranks compared as the options say: with no method by their strings, as `toSorted` does, or `numeric`, `natural`, `locale`, each `descending` or not. For an array, a Map, a Set or a plain object. `sortByAsync.iterable` takes that.
 */
export function sortByAsync<T, const Options extends AsyncSortOptions = NoMethod>(
  collection: AnyOnly<T>,
  rank: (
    value: NoInfer<T>,
    key: NoInfer<T>,
    collection: NoInfer<T>
  ) => RankOf<Options> | PromiseLike<RankOf<Options>>,
  options?: Options
): Promise<T>
export function sortByAsync<T, const Options extends AsyncSortOptions = NoMethod>(
  array: readonly T[],
  rank: (value: T, index: number, array: readonly T[]) => RankOf<Options> | PromiseLike<RankOf<Options>>,
  options?: Options
): Promise<T[]>
export function sortByAsync<K, V, const Options extends AsyncSortOptions = NoMethod>(
  map: ReadonlyMap<K, V>,
  rank: (value: V, key: K, map: ReadonlyMap<K, V>) => RankOf<Options> | PromiseLike<RankOf<Options>>,
  options?: Options
): Promise<Map<K, V>>
export function sortByAsync<T, const Options extends AsyncSortOptions = NoMethod>(
  set: ReadonlySet<T>,
  rank: (value: T, key: T, set: ReadonlySet<T>) => RankOf<Options> | PromiseLike<RankOf<Options>>,
  options?: Options
): Promise<Set<T>>
export function sortByAsync<T extends object, const Options extends AsyncSortOptions = NoMethod>(
  object: PlainObject<T>,
  rank: (value: ObjectValue<T>, key: ObjectKey<T>, object: T) => RankOf<Options> | PromiseLike<RankOf<Options>>,
  options?: Options
): Promise<WithoutSymbolKeys<T>>
export async function sortByAsync(
  collection: object,
  rank: Callback,
  options?: AsyncSortOptions
): Promise<unknown> {
  const kind = kindOf('sortByAsync', sortByAsync, collection)
  if (kind === KINDS.array) {
    return await sortArrayByAsync(collection as unknown[], rank, options)
  }
  const pairs = await sortArrayByAsync(Array.from(kind.pairs(collection)), onPair(rank, collection), options)
  return kind.of(pairs)
}
sortByAsync.iterable = sortIterableByAsync

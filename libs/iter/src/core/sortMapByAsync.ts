import type { AsyncSortOptions } from '../internal/AsyncSortOptions'
import type { RankOf } from '../internal/RankOf'
import { sortArrayByAsync } from './sortArrayByAsync'

/**
 * The entries ordered by what the selector gives, awaited once for each. As `sortArrayByAsync`.
 */
export async function sortMapByAsync<K, V, const Options extends AsyncSortOptions = AsyncSortOptions>(
  map: ReadonlyMap<K, V>,
  rank: (value: V, key: K, map: ReadonlyMap<K, V>) => RankOf<Options> | PromiseLike<RankOf<Options>>,
  options?: Options
): Promise<Map<K, V>> {
  const pairs = await sortArrayByAsync(
    Array.from(map),
    ([key, value]) => {
      return rank(value, key, map)
    },
    options
  )
  return new Map(pairs)
}

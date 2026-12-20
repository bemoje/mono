import { pairsOf } from '../internal/pairsOf'
import { sortArrayByAsync } from './sortArrayByAsync'

/**
 * The pairs ordered by what the selector gives, awaited once for each. As `sortArrayByAsync`.
 */
export async function sortEntriesByAsync<K, V>(
  entries: Iterable<readonly [K, V]>,
  rank: (
    value: V,
    key: K,
    entries: Iterable<readonly [K, V]>
  ) => number | string | bigint | Date | PromiseLike<number | string | bigint | Date>,
  options?: { concurrency?: number }
): Promise<[K, V][]> {
  return await sortArrayByAsync(
    pairsOf(entries),
    ([key, value]) => {
      return rank(value, key, entries)
    },
    options
  )
}

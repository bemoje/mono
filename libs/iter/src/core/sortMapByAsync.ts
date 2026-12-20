import { sortArrayByAsync } from './sortArrayByAsync'

/**
 * The entries ordered by what the selector gives, awaited once for each. As `sortArrayByAsync`.
 */
export async function sortMapByAsync<K, V>(
  map: ReadonlyMap<K, V>,
  rank: (
    value: V,
    key: K,
    map: ReadonlyMap<K, V>
  ) => number | string | bigint | Date | PromiseLike<number | string | bigint | Date>,
  options?: { concurrency?: number }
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

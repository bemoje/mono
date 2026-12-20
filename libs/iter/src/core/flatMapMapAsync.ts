import { flatMapArrayAsync } from './flatMapArrayAsync'

/**
 * Maps each entry to several entries, in the input's order. A later key is over an earlier one.
 */
export async function flatMapMapAsync<K, V, K2, V2>(
  map: ReadonlyMap<K, V>,
  mapper: (
    value: V,
    key: K,
    map: ReadonlyMap<K, V>
  ) => Iterable<readonly [K2, V2]> | PromiseLike<Iterable<readonly [K2, V2]>>,
  options?: { concurrency?: number }
): Promise<Map<K2, V2>> {
  const pairs = await flatMapArrayAsync(
    Array.from(map),
    ([key, value]) => {
      return mapper(value, key, map)
    },
    options
  )
  return new Map(pairs)
}

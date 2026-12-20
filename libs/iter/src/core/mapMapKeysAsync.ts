import { mapArrayAsync } from './mapArrayAsync'

/**
 * Maps the key of each entry and keeps its value, in the input's order. A later entry is over an earlier one of the
 * same new key.
 */
export async function mapMapKeysAsync<K, V, K2>(
  map: ReadonlyMap<K, V>,
  mapper: (key: K, value: V, map: ReadonlyMap<K, V>) => K2 | PromiseLike<K2>,
  options?: { concurrency?: number }
): Promise<Map<K2, V>> {
  const pairs = await mapArrayAsync(
    Array.from(map),
    async ([key, value]): Promise<[K2, V]> => {
      return [await mapper(key, value, map), value]
    },
    options
  )
  return new Map(pairs)
}

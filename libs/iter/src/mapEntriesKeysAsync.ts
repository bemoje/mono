import { mapArrayAsync } from './mapArrayAsync'

/**
 * Maps the key of each pair and keeps its value; the pairs are in the input's order.
 */
export async function mapEntriesKeysAsync<K, V, K2>(
  entries: Iterable<readonly [K, V]>,
  mapper: (key: K, value: V, entries: Iterable<readonly [K, V]>) => K2 | PromiseLike<K2>,
  options?: { concurrency?: number }
): Promise<[K2, V][]> {
  return await mapArrayAsync(
    Array.from(entries),
    async ([key, value]): Promise<[K2, V]> => {
      return [await mapper(key, value, entries), value]
    },
    options
  )
}

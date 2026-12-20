import { mapArrayAsync } from './mapArrayAsync'

/**
 * Maps the value of each pair and keeps its key; the pairs are in the input's order.
 */
export async function mapEntriesAsync<K, V, R>(
  entries: Iterable<readonly [K, V]>,
  mapper: (value: V, key: K, entries: Iterable<readonly [K, V]>) => R | PromiseLike<R>,
  options?: { concurrency?: number }
): Promise<[K, R][]> {
  return await mapArrayAsync(
    Array.from(entries),
    async ([key, value]): Promise<[K, R]> => {
      return [key, await mapper(value, key, entries)]
    },
    options
  )
}

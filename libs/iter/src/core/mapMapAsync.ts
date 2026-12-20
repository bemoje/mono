import { mapArrayAsync } from './mapArrayAsync'

/**
 * Maps the value of each entry and keeps its key, in the input's order.
 */
export async function mapMapAsync<K, V, R>(
  map: ReadonlyMap<K, V>,
  mapper: (value: V, key: K, map: ReadonlyMap<K, V>) => R | PromiseLike<R>,
  options?: { concurrency?: number }
): Promise<Map<K, R>> {
  const pairs = await mapArrayAsync(
    Array.from(map),
    async ([key, value]): Promise<[K, R]> => {
      return [key, await mapper(value, key, map)]
    },
    options
  )
  return new Map(pairs)
}

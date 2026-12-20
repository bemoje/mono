import { mapEntriesAsync } from './mapEntriesAsync'

/**
 * Maps the value of each entry and keeps its key, in the input's order.
 */
export async function mapMapAsync<K, V, R>(
  map: ReadonlyMap<K, V>,
  mapper: (value: V, key: K, map: ReadonlyMap<K, V>) => R | PromiseLike<R>,
  options?: { concurrency?: number }
): Promise<Map<K, R>> {
  const pairs = await mapEntriesAsync(
    map,
    (value, key) => {
      return mapper(value, key, map)
    },
    options
  )
  return new Map(pairs)
}

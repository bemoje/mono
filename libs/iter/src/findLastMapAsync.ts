import { findLastEntriesAsync } from './findLastEntriesAsync'

/**
 * The last value the predicate holds for, or `undefined`. Concurrency as in `findLastArrayAsync`.
 */
export async function findLastMapAsync<K, V>(
  map: ReadonlyMap<K, V>,
  predicate: (value: V, key: K, map: ReadonlyMap<K, V>) => boolean | PromiseLike<boolean>,
  options?: { concurrency?: number }
): Promise<V | undefined> {
  return await findLastEntriesAsync(
    map,
    (value, key) => {
      return predicate(value, key, map)
    },
    options
  )
}

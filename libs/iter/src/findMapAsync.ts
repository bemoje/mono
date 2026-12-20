import { findEntriesAsync } from './findEntriesAsync'

/**
 * The first value the predicate holds for, or `undefined`. Concurrency as in `findArrayAsync`.
 */
export async function findMapAsync<K, V>(
  map: ReadonlyMap<K, V>,
  predicate: (value: V, key: K, map: ReadonlyMap<K, V>) => boolean | PromiseLike<boolean>,
  options?: { concurrency?: number }
): Promise<V | undefined> {
  return await findEntriesAsync(
    map,
    (value, key) => {
      return predicate(value, key, map)
    },
    options
  )
}

import { findInEntriesAsync } from './findInEntriesAsync'

/**
 * The first value the predicate holds for, or `undefined`. Concurrency as in `findInArrayAsync`.
 */
export async function findInMapAsync<K, V>(
  map: ReadonlyMap<K, V>,
  predicate: (value: V, key: K, map: ReadonlyMap<K, V>) => boolean | PromiseLike<boolean>,
  options?: { concurrency?: number }
): Promise<V | undefined> {
  return await findInEntriesAsync(
    map,
    (value, key) => {
      return predicate(value, key, map)
    },
    options
  )
}

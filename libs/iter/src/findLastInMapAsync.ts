import { findLastInEntriesAsync } from './findLastInEntriesAsync'

/**
 * The last value the predicate holds for, or `undefined`. Concurrency as in `findLastInArrayAsync`.
 */
export async function findLastInMapAsync<K, V>(
  map: ReadonlyMap<K, V>,
  predicate: (value: V, key: K, map: ReadonlyMap<K, V>) => boolean | PromiseLike<boolean>,
  options?: { concurrency?: number }
): Promise<V | undefined> {
  return await findLastInEntriesAsync(
    map,
    (value, key) => {
      return predicate(value, key, map)
    },
    options
  )
}

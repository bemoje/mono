import { everyEntriesAsync } from './everyEntriesAsync'

/**
 * Whether the predicate holds for every value. Concurrency as in `everyArrayAsync`.
 */
export async function everyMapAsync<K, V>(
  map: ReadonlyMap<K, V>,
  predicate: (value: V, key: K, map: ReadonlyMap<K, V>) => boolean | PromiseLike<boolean>,
  options?: { concurrency?: number }
): Promise<boolean> {
  return await everyEntriesAsync(
    map,
    (value, key) => {
      return predicate(value, key, map)
    },
    options
  )
}

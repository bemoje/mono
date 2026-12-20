import { someEntriesAsync } from './someEntriesAsync'

/**
 * Whether the predicate holds for any value. Concurrency as in `someArrayAsync`.
 */
export async function someMapAsync<K, V>(
  map: ReadonlyMap<K, V>,
  predicate: (value: V, key: K, map: ReadonlyMap<K, V>) => boolean | PromiseLike<boolean>,
  options?: { concurrency?: number }
): Promise<boolean> {
  return await someEntriesAsync(
    map,
    (value, key) => {
      return predicate(value, key, map)
    },
    options
  )
}

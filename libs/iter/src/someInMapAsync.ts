import { someInEntriesAsync } from './someInEntriesAsync'

/**
 * Whether the predicate holds for any value. Concurrency as in `someInArrayAsync`.
 */
export async function someInMapAsync<K, V>(
  map: ReadonlyMap<K, V>,
  predicate: (value: V, key: K, map: ReadonlyMap<K, V>) => boolean | PromiseLike<boolean>,
  options?: { concurrency?: number }
): Promise<boolean> {
  return await someInEntriesAsync(
    map,
    (value, key) => {
      return predicate(value, key, map)
    },
    options
  )
}

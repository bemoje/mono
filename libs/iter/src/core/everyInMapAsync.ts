import { everyInArrayAsync } from './everyInArrayAsync'

/**
 * Whether the predicate holds for every value. Concurrency as in `everyInArrayAsync`.
 */
export async function everyInMapAsync<K, V>(
  map: ReadonlyMap<K, V>,
  predicate: (value: V, key: K, map: ReadonlyMap<K, V>) => boolean | PromiseLike<boolean>,
  options?: { concurrency?: number }
): Promise<boolean> {
  return await everyInArrayAsync(
    Array.from(map),
    ([key, value]) => {
      return predicate(value, key, map)
    },
    options
  )
}

import { findLastInArrayAsync } from './findLastInArrayAsync'

/**
 * The last value the predicate holds for, or `undefined`. Concurrency as in `findLastInArrayAsync`.
 */
export async function findLastInMapAsync<K, V>(
  map: ReadonlyMap<K, V>,
  predicate: (value: V, key: K, map: ReadonlyMap<K, V>) => boolean | PromiseLike<boolean>,
  options?: { concurrency?: number }
): Promise<V | undefined> {
  const pair = await findLastInArrayAsync(
    Array.from(map),
    ([key, value]) => {
      return predicate(value, key, map)
    },
    options
  )
  return pair?.[1]
}

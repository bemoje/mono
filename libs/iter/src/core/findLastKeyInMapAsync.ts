import { findLastInArrayAsync } from './findLastInArrayAsync'

/**
 * The last key whose value the predicate holds for, or `undefined`. Concurrency as in `findLastInArrayAsync`.
 */
export async function findLastKeyInMapAsync<K, V>(
  map: ReadonlyMap<K, V>,
  predicate: (value: V, key: K, map: ReadonlyMap<K, V>) => boolean | PromiseLike<boolean>,
  options?: { concurrency?: number }
): Promise<K | undefined> {
  const pair = await findLastInArrayAsync(
    Array.from(map),
    ([key, value]) => {
      return predicate(value, key, map)
    },
    options
  )
  return pair?.[0]
}

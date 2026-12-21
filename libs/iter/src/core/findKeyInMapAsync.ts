import { findInArrayAsync } from './findInArrayAsync'

/**
 * The first key whose value the predicate holds for, or `undefined`. Concurrency as in `findInArrayAsync`.
 */
export async function findKeyInMapAsync<K, V>(
  map: ReadonlyMap<K, V>,
  predicate: (value: V, key: K, map: ReadonlyMap<K, V>) => boolean | PromiseLike<boolean>,
  options?: { concurrency?: number }
): Promise<K | undefined> {
  const pair = await findInArrayAsync(
    Array.from(map),
    ([key, value]) => {
      return predicate(value, key, map)
    },
    options
  )
  return pair?.[0]
}

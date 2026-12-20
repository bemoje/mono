import { findLastArrayAsync } from './findLastArrayAsync'
import { pairsOf } from './internal/pairsOf'

/**
 * The last value the predicate holds for, or `undefined`. Concurrency as in `findLastArrayAsync`.
 */
export async function findLastEntriesAsync<K, V>(
  entries: Iterable<readonly [K, V]>,
  predicate: (value: V, key: K, entries: Iterable<readonly [K, V]>) => boolean | PromiseLike<boolean>,
  options?: { concurrency?: number }
): Promise<V | undefined> {
  const pair = await findLastArrayAsync(
    pairsOf(entries),
    ([key, value]) => {
      return predicate(value, key, entries)
    },
    options
  )
  return pair?.[1]
}

import { findInArrayAsync } from './findInArrayAsync'
import { pairsOf } from '../internal/pairsOf'

/**
 * The first value the predicate holds for, or `undefined`. Concurrency as in `findInArrayAsync`.
 */
export async function findInEntriesAsync<K, V>(
  entries: Iterable<readonly [K, V]>,
  predicate: (value: V, key: K, entries: Iterable<readonly [K, V]>) => boolean | PromiseLike<boolean>,
  options?: { concurrency?: number }
): Promise<V | undefined> {
  const pair = await findInArrayAsync(
    pairsOf(entries),
    ([key, value]) => {
      return predicate(value, key, entries)
    },
    options
  )
  return pair?.[1]
}

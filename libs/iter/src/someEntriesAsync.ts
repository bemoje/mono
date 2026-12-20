import { someArrayAsync } from './someArrayAsync'
import { pairsOf } from './internal/pairsOf'

/**
 * Whether the predicate holds for any value. Concurrency as in `someArrayAsync`.
 */
export async function someEntriesAsync<K, V>(
  entries: Iterable<readonly [K, V]>,
  predicate: (value: V, key: K, entries: Iterable<readonly [K, V]>) => boolean | PromiseLike<boolean>,
  options?: { concurrency?: number }
): Promise<boolean> {
  return await someArrayAsync(
    pairsOf(entries),
    ([key, value]) => {
      return predicate(value, key, entries)
    },
    options
  )
}

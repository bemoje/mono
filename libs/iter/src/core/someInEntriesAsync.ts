import { someInArrayAsync } from './someInArrayAsync'
import { pairsOf } from '../internal/pairsOf'

/**
 * Whether the predicate holds for any value. Concurrency as in `someInArrayAsync`.
 */
export async function someInEntriesAsync<K, V>(
  entries: Iterable<readonly [K, V]>,
  predicate: (value: V, key: K, entries: Iterable<readonly [K, V]>) => boolean | PromiseLike<boolean>,
  options?: { concurrency?: number }
): Promise<boolean> {
  return await someInArrayAsync(
    pairsOf(entries),
    ([key, value]) => {
      return predicate(value, key, entries)
    },
    options
  )
}

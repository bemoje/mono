import { everyArrayAsync } from './everyArrayAsync'
import { pairsOf } from './internal/pairsOf'

/**
 * Whether the predicate holds for every value. Concurrency as in `everyArrayAsync`.
 */
export async function everyEntriesAsync<K, V>(
  entries: Iterable<readonly [K, V]>,
  predicate: (value: V, key: K, entries: Iterable<readonly [K, V]>) => boolean | PromiseLike<boolean>,
  options?: { concurrency?: number }
): Promise<boolean> {
  return await everyArrayAsync(
    pairsOf(entries),
    ([key, value]) => {
      return predicate(value, key, entries)
    },
    options
  )
}

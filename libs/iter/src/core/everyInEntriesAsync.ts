import { everyInArrayAsync } from './everyInArrayAsync'
import { pairsOf } from '../internal/pairsOf'

/**
 * Whether the predicate holds for every value. Concurrency as in `everyInArrayAsync`.
 */
export async function everyInEntriesAsync<K, V>(
  entries: Iterable<readonly [K, V]>,
  predicate: (value: V, key: K, entries: Iterable<readonly [K, V]>) => boolean | PromiseLike<boolean>,
  options?: { concurrency?: number }
): Promise<boolean> {
  return await everyInArrayAsync(
    pairsOf(entries),
    ([key, value]) => {
      return predicate(value, key, entries)
    },
    options
  )
}

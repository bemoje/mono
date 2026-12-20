import { flatMapArrayAsync } from './flatMapArrayAsync'
import { pairsOf } from '../internal/pairsOf'

/**
 * Maps each pair to several pairs and gives them one after another in the input's order.
 */
export async function flatMapEntriesAsync<K, V, K2, V2>(
  entries: Iterable<readonly [K, V]>,
  mapper: (
    value: V,
    key: K,
    entries: Iterable<readonly [K, V]>
  ) => Iterable<readonly [K2, V2]> | PromiseLike<Iterable<readonly [K2, V2]>>,
  options?: { concurrency?: number }
): Promise<[K2, V2][]> {
  const pairs = await flatMapArrayAsync(
    Array.from(entries),
    ([key, value]) => {
      return mapper(value, key, entries)
    },
    options
  )
  return pairsOf(pairs)
}

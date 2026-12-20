import { filterArrayAsync } from './filterArrayAsync'
import { pairsOf } from '../internal/pairsOf'

/**
 * Keeps the pairs whose key the predicate holds for, in order. `ctx.stop()` as in `filterArrayAsync`.
 */
export async function filterEntriesKeysAsync<K, V>(
  entries: Iterable<readonly [K, V]>,
  predicate: (
    key: K,
    value: V,
    entries: Iterable<readonly [K, V]>,
    ctx: { stop: () => void }
  ) => boolean | PromiseLike<boolean>,
  options?: { concurrency?: number }
): Promise<[K, V][]> {
  return await filterArrayAsync(
    pairsOf(entries),
    ([key, value], _index, _pairs, ctx) => {
      return predicate(key, value, entries, ctx)
    },
    options
  )
}

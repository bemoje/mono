import { filterEntriesKeysAsync } from './filterEntriesKeysAsync'

/**
 * Keeps the entries whose key the predicate holds for, in order. `ctx.stop()` as in `filterArrayAsync`.
 */
export async function filterMapKeysAsync<K, V>(
  map: ReadonlyMap<K, V>,
  predicate: (
    key: K,
    value: V,
    map: ReadonlyMap<K, V>,
    ctx: { stop: () => void }
  ) => boolean | PromiseLike<boolean>,
  options?: { concurrency?: number }
): Promise<Map<K, V>> {
  const pairs = await filterEntriesKeysAsync(
    map,
    (key, value, _entries, ctx) => {
      return predicate(key, value, map, ctx)
    },
    options
  )
  return new Map(pairs)
}

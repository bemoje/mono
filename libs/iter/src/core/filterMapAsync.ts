import { filterArrayAsync } from './filterArrayAsync'

/**
 * Keeps the entries whose value the predicate holds for, in order. `ctx.stop()` as in `filterArrayAsync`.
 */
export async function filterMapAsync<K, V>(
  map: ReadonlyMap<K, V>,
  predicate: (
    value: V,
    key: K,
    map: ReadonlyMap<K, V>,
    ctx: { stop: () => void }
  ) => boolean | PromiseLike<boolean>,
  options?: { concurrency?: number }
): Promise<Map<K, V>> {
  const pairs = await filterArrayAsync(
    Array.from(map),
    ([key, value], _index, _pairs, ctx) => {
      return predicate(value, key, map, ctx)
    },
    options
  )
  return new Map(pairs)
}

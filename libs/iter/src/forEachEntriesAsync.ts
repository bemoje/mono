import { forEachArrayAsync } from './forEachArrayAsync'
import { pairsOf } from './internal/pairsOf'

/**
 * Runs the callback for each pair. `ctx.stop()` as in `forEachArrayAsync`.
 */
export async function forEachEntriesAsync<K, V>(
  entries: Iterable<readonly [K, V]>,
  callback: (
    value: V,
    key: K,
    entries: Iterable<readonly [K, V]>,
    ctx: { stop: () => void }
  ) => void | PromiseLike<void>,
  options?: { concurrency?: number }
): Promise<void> {
  await forEachArrayAsync(
    pairsOf(entries),
    ([key, value], _index, _pairs, ctx) => {
      return callback(value, key, entries, ctx)
    },
    options
  )
}

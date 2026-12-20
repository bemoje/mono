import { forEachInArrayAsync } from './forEachInArrayAsync'
import { pairsOf } from '../internal/pairsOf'

/**
 * Runs the callback for each pair. `ctx.stop()` as in `forEachInArrayAsync`.
 */
export async function forEachInEntriesAsync<K, V>(
  entries: Iterable<readonly [K, V]>,
  callback: (value: V, key: K, entries: Iterable<readonly [K, V]>, ctx: { stop: () => void }) => unknown,
  options?: { concurrency?: number }
): Promise<void> {
  await forEachInArrayAsync(
    pairsOf(entries),
    ([key, value], _index, _pairs, ctx) => {
      return callback(value, key, entries, ctx)
    },
    options
  )
}

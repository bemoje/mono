import { forEachInEntriesAsync } from './forEachInEntriesAsync'

/**
 * Runs the callback for each entry. `ctx.stop()` as in `forEachInArrayAsync`.
 */
export async function forEachInMapAsync<K, V>(
  map: ReadonlyMap<K, V>,
  callback: (value: V, key: K, map: ReadonlyMap<K, V>, ctx: { stop: () => void }) => unknown,
  options?: { concurrency?: number }
): Promise<void> {
  await forEachInEntriesAsync(
    map,
    (value, key, _entries, ctx) => {
      return callback(value, key, map, ctx)
    },
    options
  )
}

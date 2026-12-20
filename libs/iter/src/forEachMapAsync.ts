import { forEachEntriesAsync } from './forEachEntriesAsync'

/**
 * Runs the callback for each entry. `ctx.stop()` as in `forEachArrayAsync`.
 */
export async function forEachMapAsync<K, V>(
  map: ReadonlyMap<K, V>,
  callback: (value: V, key: K, map: ReadonlyMap<K, V>, ctx: { stop: () => void }) => void | PromiseLike<void>,
  options?: { concurrency?: number }
): Promise<void> {
  await forEachEntriesAsync(
    map,
    (value, key, _entries, ctx) => {
      return callback(value, key, map, ctx)
    },
    options
  )
}

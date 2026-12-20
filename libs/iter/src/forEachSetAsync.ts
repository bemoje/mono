import { forEachArrayAsync } from './forEachArrayAsync'

/**
 * Runs the callback for each value. `ctx.stop()` as in `forEachArrayAsync`.
 */
export async function forEachSetAsync<T>(
  set: ReadonlySet<T>,
  callback: (value: T, key: T, set: ReadonlySet<T>, ctx: { stop: () => void }) => void | PromiseLike<void>,
  options?: { concurrency?: number }
): Promise<void> {
  await forEachArrayAsync(
    Array.from(set),
    (value, _index, _values, ctx) => {
      return callback(value, value, set, ctx)
    },
    options
  )
}

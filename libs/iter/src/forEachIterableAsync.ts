import { forEachArrayAsync } from './forEachArrayAsync'

/**
 * Runs the callback for each value. `ctx.stop()` as in `forEachArrayAsync`.
 */
export async function forEachIterableAsync<T>(
  iterable: Iterable<T>,
  callback: (value: T, index: number, ctx: { stop: () => void }) => void | PromiseLike<void>,
  options?: { concurrency?: number }
): Promise<void> {
  await forEachArrayAsync(
    Array.from(iterable),
    (value, index, _values, ctx) => {
      return callback(value, index, ctx)
    },
    options
  )
}

import { forEachInArrayAsync } from './forEachInArrayAsync'

/**
 * Runs the callback for each value. `ctx.stop()` as in `forEachInArrayAsync`.
 */
export async function forEachInIterableAsync<T>(
  iterable: Iterable<T>,
  callback: (value: T, index: number, ctx: { stop: () => void }) => unknown,
  options?: { concurrency?: number }
): Promise<void> {
  await forEachInArrayAsync(
    Array.from(iterable),
    (value, index, _values, ctx) => {
      return callback(value, index, ctx)
    },
    options
  )
}

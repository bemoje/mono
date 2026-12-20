import { forEachInArrayAsync } from './forEachInArrayAsync'

/**
 * Runs the callback for each value. `ctx.stop()` as in `forEachInArrayAsync`.
 */
export async function forEachInSetAsync<T>(
  set: ReadonlySet<T>,
  callback: (value: T, key: T, set: ReadonlySet<T>, ctx: { stop: () => void }) => unknown,
  options?: { concurrency?: number }
): Promise<void> {
  await forEachInArrayAsync(
    Array.from(set),
    (value, _index, _values, ctx) => {
      return callback(value, value, set, ctx)
    },
    options
  )
}

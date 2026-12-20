import { mapConcurrently } from '../internal/mapConcurrently'

/**
 * Runs the callback for each value. After `ctx.stop()` no callback starts; with no `concurrency` all have started at
 * once, so it holds only when called before the callback's first `await`.
 */
export async function forEachInArrayAsync<T>(
  array: readonly T[],
  callback: (value: T, index: number, array: readonly T[], ctx: { stop: () => void }) => unknown,
  options?: { concurrency?: number }
): Promise<void> {
  await mapConcurrently(
    array,
    (value, index, ctx) => {
      return callback(value, index, array, ctx)
    },
    options
  )
}

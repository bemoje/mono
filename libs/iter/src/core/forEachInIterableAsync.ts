import { enumerate } from '../internal/enumerate'
import { mapConcurrently } from '../internal/mapConcurrently'

/**
 * Runs the callback for each value, read only when its callback can start: with no `concurrency` all are read at once.
 * After `ctx.stop()` no callback starts and the input is read no further.
 */
export async function forEachInIterableAsync<T>(
  iterable: Iterable<T>,
  callback: (value: T, index: number, ctx: { stop: () => void }) => unknown,
  options?: { concurrency?: number }
): Promise<void> {
  await mapConcurrently(enumerate(iterable), callback, options)
}

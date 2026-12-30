import { mapConcurrently } from '../internal/mapConcurrently'
import { presentEntries } from '../internal/presentEntries'

/**
 * Runs the callback for each value that the array holds at the call. After a stop no callback starts; with no
 * concurrency limit all have started at once, so a stop holds only when called before the callback's first
 * `await`.
 */
export async function forEachInArrayAsync<T>(
  array: readonly T[],
  callback: (value: T, index: number, array: readonly T[], ctx: { stop: () => void }) => unknown,
  options?: { concurrency?: number }
): Promise<void> {
  await mapConcurrently(
    presentEntries(array),
    (value, index, ctx) => {
      return callback(value, index, array, ctx)
    },
    options
  )
}

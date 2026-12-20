import { assertConcurrency } from './internal/assertConcurrency'
import { forEachAsync } from 'es-toolkit/array/forEachAsync'
import { stopContext } from './internal/stopContext'

/**
 * Runs the callback for each value. After `ctx.stop()` no callback starts; with no `concurrency` all have started at
 * once, so it holds only when called before the callback's first `await`.
 */
export async function forEachArrayAsync<T>(
  array: readonly T[],
  callback: (value: T, index: number, array: readonly T[], ctx: { stop: () => void }) => void | PromiseLike<void>,
  options?: { concurrency?: number }
): Promise<void> {
  assertConcurrency(options?.concurrency)
  const { ctx, isStopped } = stopContext()
  await forEachAsync(
    array,
    async (value, index) => {
      if (!isStopped()) {
        await callback(value, index, array, ctx)
      }
    },
    options
  )
}

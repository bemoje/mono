import { stopContext } from './stopContext'

/**
 * Runs the callback for each value and gives what each gave, at its index. Callbacks start in index order, at most
 * `concurrency` at once (with none, all at once), the next when one finishes. A hole of a sparse array is skipped, as
 * `Array.prototype.map` does, also by the async `find`, `findLast` and `findIndex`, though the native ones visit it.
 * Once a callback calls `ctx.stop()`, none starts: the results are those of the values started. Once one
 * rejects or throws, none starts and the result rejects with the first rejection.
 */
export async function mapConcurrently<T, R>(
  array: readonly T[],
  callback: (value: T, index: number, ctx: { stop: () => void }) => R | PromiseLike<R>,
  options?: { concurrency?: number }
): Promise<R[]> {
  assertConcurrency(options?.concurrency)
  const { ctx, isStopped } = stopContext()
  const entries = array.entries()
  const results: R[] = []
  const work = async () => {
    for (const [index, value] of entries) {
      if (isStopped()) {
        return
      }
      if (!(index in array)) {
        continue
      }
      try {
        results[index] = await callback(value, index, ctx)
      } catch (error) {
        ctx.stop()
        // eslint-disable-next-line bemoje/no-bare-rethrow -- the result rejects with what the callback rejected with, as Promise.all does
        throw error
      }
    }
  }
  const workerCount = Math.min(options?.concurrency ?? array.length, array.length)
  await Promise.all(Array.from({ length: workerCount }, work))
  return results
}

function assertConcurrency(concurrency: number | undefined): void {
  if (concurrency === undefined || (Number.isInteger(concurrency) && concurrency > 0)) {
    return
  }
  throw new RangeError(`concurrency must be a whole number above 0, got ${concurrency}`)
}

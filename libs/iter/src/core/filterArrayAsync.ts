import { assertConcurrency } from '../internal/assertConcurrency'
import { filterAsync } from 'es-toolkit/array/filterAsync'
import { stopContext } from '../internal/stopContext'
import { untilRejected } from '../internal/untilRejected'

/**
 * Keeps the values the predicate holds for, in order. After `ctx.stop()` no predicate starts; with no `concurrency`
 * all have started at once, so it holds only when called before the predicate's first `await`.
 */
export async function filterArrayAsync<T>(
  array: readonly T[],
  predicate: (
    value: T,
    index: number,
    array: readonly T[],
    ctx: { stop: () => void }
  ) => boolean | PromiseLike<boolean>,
  options?: { concurrency?: number }
): Promise<T[]> {
  assertConcurrency(options?.concurrency)
  const { ctx, isStopped } = stopContext()
  return await filterAsync(
    array,
    untilRejected(async (value: T, index: number) => {
      return !isStopped() && (await predicate(value, index, array, ctx))
    }),
    options
  )
}

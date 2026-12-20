import { assertConcurrency } from './internal/assertConcurrency'
import { limitAsync } from 'es-toolkit/promise/limitAsync'
import { untilRejected } from './internal/untilRejected'

/**
 * As `Array.prototype.findIndex`, async: the least index the predicate holds for, or `-1`. `concurrency` caps how many
 * predicates run at once; they start in index order, and none starts once its index cannot be the answer or one has
 * rejected. With no `concurrency` all start at once.
 */
export async function findIndexInArrayAsync<T>(
  array: readonly T[],
  predicate: (value: T, index: number, array: readonly T[]) => boolean | PromiseLike<boolean>,
  options?: { concurrency?: number }
): Promise<number> {
  assertConcurrency(options?.concurrency)
  let leastFound = Infinity
  const test = untilRejected(async (value: T, index: number) => {
    if (index < leastFound && (await predicate(value, index, array))) {
      leastFound = Math.min(leastFound, index)
    }
  })
  const run = options?.concurrency === undefined ? test : limitAsync(test, options.concurrency)
  await Promise.all(array.map(run))
  return leastFound === Infinity ? -1 : leastFound
}

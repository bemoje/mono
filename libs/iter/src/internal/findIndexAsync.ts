import { assertConcurrency } from './assertConcurrency'
import { limitAsync } from 'es-toolkit/promise/limitAsync'

/**
 * The least index the predicate holds for, or `-1`. Predicates start in index order; none starts once its index
 * cannot be the answer or a predicate has rejected. With no `concurrency` all start at once.
 */
export async function findIndexAsync<T>(
  array: readonly T[],
  predicate: (value: T, index: number, array: readonly T[]) => boolean | PromiseLike<boolean>,
  options?: { concurrency?: number }
): Promise<number> {
  assertConcurrency(options?.concurrency)
  let leastFound = Infinity
  let hasRejected = false
  const canChangeAnswer = (index: number) => {
    return !hasRejected && index < leastFound
  }
  const test = async (value: T, index: number) => {
    if (!canChangeAnswer(index)) {
      return
    }
    let hasResolved = false
    try {
      if (await predicate(value, index, array)) {
        leastFound = Math.min(leastFound, index)
      }
      hasResolved = true
    } finally {
      hasRejected ||= !hasResolved
    }
  }
  const run = options?.concurrency === undefined ? test : limitAsync(test, options.concurrency)
  await Promise.all(array.map(run))
  return leastFound === Infinity ? -1 : leastFound
}

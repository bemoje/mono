import { assertConcurrency } from '../internal/assertConcurrency'
import { mapAsync } from 'es-toolkit/array/mapAsync'
import { untilRejected } from '../internal/untilRejected'

/**
 * Maps each value; the results are in the input's order.
 */
export async function mapArrayAsync<T, R>(
  array: readonly T[],
  mapper: (value: T, index: number, array: readonly T[]) => R | PromiseLike<R>,
  options?: { concurrency?: number }
): Promise<R[]> {
  assertConcurrency(options?.concurrency)
  return await mapAsync(
    array,
    untilRejected(async (value: T, index: number) => {
      return await mapper(value, index, array)
    }),
    options
  )
}

import { assertConcurrency } from '../internal/assertConcurrency'
import { flatMapAsync } from 'es-toolkit/array/flatMapAsync'
import { untilRejected } from '../internal/untilRejected'

/**
 * Maps each value to several, any iterable, and gives them one after another in the input's order.
 */
export async function flatMapArrayAsync<T, R>(
  array: readonly T[],
  mapper: (value: T, index: number, array: readonly T[]) => Iterable<R> | PromiseLike<Iterable<R>>,
  options?: { concurrency?: number }
): Promise<R[]> {
  assertConcurrency(options?.concurrency)
  return await flatMapAsync(
    array,
    untilRejected(async (value: T, index: number) => {
      return Array.from(await mapper(value, index, array))
    }),
    options
  )
}

import { mapConcurrently } from '../internal/mapConcurrently'
import { presentEntries } from '../internal/presentEntries'

/**
 * Maps each value that the array holds at the call; the results are in its order.
 */
export async function mapArrayAsync<T, R>(
  array: readonly T[],
  mapper: (value: T, index: number, array: readonly T[]) => R | PromiseLike<R>,
  options?: { concurrency?: number }
): Promise<R[]> {
  const { length } = array
  const mapped = await mapConcurrently(
    presentEntries(array),
    (value, index) => {
      return mapper(value, index, array)
    },
    options
  )
  // A hole at the end is skipped, so nothing was put at its index
  mapped.length = length
  return mapped
}

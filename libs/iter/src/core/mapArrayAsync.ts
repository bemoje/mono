import { mapConcurrently } from '../internal/mapConcurrently'

/**
 * Maps each value; the results are in the input's order.
 */
export async function mapArrayAsync<T, R>(
  array: readonly T[],
  mapper: (value: T, index: number, array: readonly T[]) => R | PromiseLike<R>,
  options?: { concurrency?: number }
): Promise<R[]> {
  const mapped = await mapConcurrently(
    array,
    (value, index) => {
      return mapper(value, index, array)
    },
    options
  )
  // A hole at the end is skipped, so nothing was put at its index
  mapped.length = array.length
  return mapped
}

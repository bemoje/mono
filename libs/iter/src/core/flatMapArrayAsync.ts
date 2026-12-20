import { arrayOf } from '../internal/arrayOf'
import { mapConcurrently } from '../internal/mapConcurrently'

/**
 * Maps each value to several, any iterable, and gives them one after another in the input's order.
 */
export async function flatMapArrayAsync<T, R>(
  array: readonly T[],
  mapper: (value: T, index: number, array: readonly T[]) => Iterable<R> | PromiseLike<Iterable<R>>,
  options?: { concurrency?: number }
): Promise<R[]> {
  const groups = await mapConcurrently(
    array,
    async (value, index) => {
      return arrayOf(await mapper(value, index, array))
    },
    options
  )
  return groups.flat()
}

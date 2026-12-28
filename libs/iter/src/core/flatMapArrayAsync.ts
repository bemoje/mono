import { arrayOf } from '../internal/arrayOf'
import { mapConcurrently } from '../internal/mapConcurrently'
import { presentEntries } from '../internal/presentEntries'

/**
 * Maps each value that the array holds at the call to several, any iterable but a string, which is one value, and gives
 * them one after another in its order.
 */
export async function flatMapArrayAsync<T, R>(
  array: readonly T[],
  mapper: (value: T, index: number, array: readonly T[]) => Iterable<R> | PromiseLike<Iterable<R>>,
  options?: { concurrency?: number }
): Promise<R[]> {
  const groups = await mapConcurrently(
    presentEntries(array),
    (value, index) => {
      return mapper(value, index, array)
    },
    options
  )
  return groups.flatMap((group) => {
    return arrayOf(group)
  })
}

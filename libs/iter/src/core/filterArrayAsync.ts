import { mapConcurrently } from '../internal/mapConcurrently'
import { presentEntries } from '../internal/presentEntries'

/**
 * Keeps the values the predicate holds for, in order, of the array as it is at the call, in a plain array. After a
 * stop no predicate starts; with no concurrency limit all have started at once, so a stop holds only when called
 * before the predicate's first `await`.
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
  const entries = presentEntries(array)
  const holds = await mapConcurrently(
    entries,
    (value, index, ctx) => {
      return predicate(value, index, array, ctx)
    },
    options
  )
  const kept = entries.filter(([index]) => {
    return holds[index]
  })
  return kept.map(([, value]) => {
    return value
  })
}

import { mapConcurrently } from '../internal/mapConcurrently'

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
  const holds = await mapConcurrently(
    array,
    (value, index, ctx) => {
      return predicate(value, index, array, ctx)
    },
    options
  )
  return array.filter((_value, index) => {
    return holds[index]
  })
}

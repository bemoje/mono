import { filterArrayAsync } from './filterArrayAsync'

/**
 * Keeps the values the predicate holds for, in order. `ctx.stop()` as in `filterArrayAsync`.
 */
export async function filterSetAsync<T>(
  set: ReadonlySet<T>,
  predicate: (value: T, key: T, set: ReadonlySet<T>, ctx: { stop: () => void }) => boolean | PromiseLike<boolean>,
  options?: { concurrency?: number }
): Promise<Set<T>> {
  const values = await filterArrayAsync(
    Array.from(set),
    (value, _index, _values, ctx) => {
      return predicate(value, value, set, ctx)
    },
    options
  )
  return new Set(values)
}

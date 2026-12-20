import { flatMapArrayAsync } from './flatMapArrayAsync'

/**
 * Maps each value to several, in the input's order. Values that are the same become one.
 */
export async function flatMapSetAsync<T, R>(
  set: ReadonlySet<T>,
  mapper: (value: T, key: T, set: ReadonlySet<T>) => Iterable<R> | PromiseLike<Iterable<R>>,
  options?: { concurrency?: number }
): Promise<Set<R>> {
  const values = await flatMapArrayAsync(
    Array.from(set),
    (value) => {
      return mapper(value, value, set)
    },
    options
  )
  return new Set(values)
}

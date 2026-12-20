import { mapArrayAsync } from './mapArrayAsync'

/**
 * Maps each value, in the input's order. Values that map to the same one become one.
 */
export async function mapSetAsync<T, R>(
  set: ReadonlySet<T>,
  mapper: (value: T, key: T, set: ReadonlySet<T>) => R | PromiseLike<R>,
  options?: { concurrency?: number }
): Promise<Set<R>> {
  const values = await mapArrayAsync(
    Array.from(set),
    (value) => {
      return mapper(value, value, set)
    },
    options
  )
  return new Set(values)
}

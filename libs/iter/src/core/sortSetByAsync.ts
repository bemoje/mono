import { sortArrayByAsync } from './sortArrayByAsync'

/**
 * The values ordered by what the selector gives, awaited once for each. As `sortArrayByAsync`.
 */
export async function sortSetByAsync<T>(
  set: ReadonlySet<T>,
  rank: (
    value: T,
    key: T,
    set: ReadonlySet<T>
  ) => number | string | bigint | Date | PromiseLike<number | string | bigint | Date>,
  options?: { concurrency?: number }
): Promise<Set<T>> {
  const values = await sortArrayByAsync(
    Array.from(set),
    (value) => {
      return rank(value, value, set)
    },
    options
  )
  return new Set(values)
}

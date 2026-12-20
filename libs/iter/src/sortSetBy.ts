import { sortIterableBy } from './sortIterableBy'

/**
 * The values ordered by what the selector gives, called once for each. As `sortArrayBy`.
 */
export function sortSetBy<T>(
  set: ReadonlySet<T>,
  rank: (value: T, key: T, set: ReadonlySet<T>) => number | string | bigint | Date
): Set<T> {
  return new Set(
    sortIterableBy(set, (value) => {
      return rank(value, value, set)
    })
  )
}

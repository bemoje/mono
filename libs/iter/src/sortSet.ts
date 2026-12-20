import { sortIterable } from './sortIterable'

/**
 * The values ordered by the comparator, or as `toSorted` orders with none.
 */
export function sortSet<T>(set: ReadonlySet<T>, compare?: (a: T, b: T) => number): Set<T> {
  return new Set(sortIterable(set, compare))
}

import asyncToArray from 'iter-tools/methods/async-to-array'
import { sortIterable } from './sortIterable'

/**
 * Reads all of it, and gives the values ordered by the comparator, or as `toSorted` orders with none.
 */
export async function sortAsyncIterable<T>(
  iterable: AsyncIterable<T>,
  compare?: (a: T, b: T) => number
): Promise<T[]> {
  return sortIterable(await asyncToArray(iterable), compare)
}

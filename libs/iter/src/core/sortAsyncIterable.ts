import type { Sortable } from '../types/Sortable'

/**
 * Reads all of it, and gives the values ordered by the comparator, or as `Array.prototype.toSorted` orders with none.
 */
export function sortAsyncIterable<T>(iterable: AsyncIterable<T>, compare: (a: T, b: T) => number): Promise<T[]>
export function sortAsyncIterable<T>(
  iterable: AsyncIterable<T> & AsyncIterable<Sortable>,
  compare?: (a: T, b: T) => number
): Promise<T[]>
export async function sortAsyncIterable<T>(
  iterable: AsyncIterable<T>,
  compare?: (a: T, b: T) => number
): Promise<T[]> {
  const values = await Array.fromAsync(iterable)
  return values.sort(compare)
}

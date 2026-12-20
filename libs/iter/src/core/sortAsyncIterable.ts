/**
 * Reads all of it, and gives the values ordered by the comparator, or as `toSorted` orders with none.
 */
export async function sortAsyncIterable<T>(
  iterable: AsyncIterable<T>,
  compare?: (a: T, b: T) => number
): Promise<T[]> {
  const values = await Array.fromAsync(iterable)
  return values.sort(compare)
}

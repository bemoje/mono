/**
 * Reads all of it, and gives the values in an array in the opposite order.
 */
export async function reverseAsyncIterable<T>(iterable: AsyncIterable<T>): Promise<T[]> {
  const values = await Array.fromAsync(iterable)
  return values.reverse()
}

import asyncReverse from 'iter-tools/methods/async-reverse'
import asyncToArray from 'iter-tools/methods/async-to-array'

/**
 * Reads all of it, and gives the values in an array in the opposite order.
 */
export async function reverseAsyncIterable<T>(iterable: AsyncIterable<T>): Promise<T[]> {
  return await asyncToArray(asyncReverse(iterable))
}

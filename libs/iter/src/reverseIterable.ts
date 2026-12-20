import reverse from 'iter-tools/methods/reverse'

/**
 * Reads all of it, and gives the values in an array in the opposite order.
 */
export function reverseIterable<T>(iterable: Iterable<T>): T[] {
  return Array.from(reverse(iterable))
}

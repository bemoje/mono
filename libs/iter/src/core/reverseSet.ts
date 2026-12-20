import { reverseIterable } from './reverseIterable'

/**
 * The values in the opposite order.
 */
export function reverseSet<T>(set: ReadonlySet<T>): Set<T> {
  return new Set(reverseIterable(set))
}

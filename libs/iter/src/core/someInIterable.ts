import { iteratorOf } from '../internal/iteratorOf'

/**
 * Whether the predicate holds for any value; `false` for none at all.
 */
export function someInIterable<T>(
  iterable: Iterable<T>,
  predicate: (value: T, index: number) => boolean
): boolean {
  return iteratorOf(iterable).some(predicate)
}

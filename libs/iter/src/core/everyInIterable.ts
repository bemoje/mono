import { iteratorOf } from '../internal/iteratorOf'

/**
 * Whether the predicate holds for every value; `true` for none at all.
 */
export function everyInIterable<T>(
  iterable: Iterable<T>,
  predicate: (value: T, index: number) => boolean
): boolean {
  return iteratorOf(iterable).every(predicate)
}

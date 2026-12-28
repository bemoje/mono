import { iteratorOf } from '../internal/iteratorOf'

/**
 * Maps each value, lazily.
 */
export function mapIterable<T, R>(
  iterable: Iterable<T>,
  mapper: (value: T, index: number) => R
): IterableIterator<R> {
  return iteratorOf(iterable).map(mapper)
}

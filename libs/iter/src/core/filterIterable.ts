import { iteratorOf } from '../internal/iteratorOf'

/**
 * Keeps the values the predicate holds for, lazily. A type guard narrows them.
 */
export function filterIterable<T, S extends T>(
  iterable: Iterable<T>,
  predicate: (value: T, index: number) => value is S
): IterableIterator<S>
export function filterIterable<T>(
  iterable: Iterable<T>,
  predicate: (value: T, index: number) => boolean
): IterableIterator<T>
export function filterIterable<T>(
  iterable: Iterable<T>,
  predicate: (value: T, index: number) => boolean
): IterableIterator<T> {
  return iteratorOf(iterable).filter(predicate)
}

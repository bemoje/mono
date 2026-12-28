import { iteratorOf } from '../internal/iteratorOf'

/**
 * Keeps the values the predicate holds for, lazily. A type guard narrows them.
 */
export function filterIterable<T, S extends T>(
  iterable: Iterable<T>,
  predicate: (value: T, index: number) => value is S
): IteratorObject<S, undefined>
export function filterIterable<T>(
  iterable: Iterable<T>,
  predicate: (value: T, index: number) => boolean
): IteratorObject<T, undefined>
export function filterIterable<T>(
  iterable: Iterable<T>,
  predicate: (value: T, index: number) => boolean
): IteratorObject<T, undefined> {
  return iteratorOf(iterable).filter(predicate)
}

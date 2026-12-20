import { filterSequentially } from '../internal/filterSequentially'

/**
 * Keeps the values the predicate holds for, lazily, one at a time as they are asked for. A type guard narrows them.
 */
export function filterAsyncIterable<T, S extends T>(
  iterable: AsyncIterable<T>,
  predicate: (value: T, index: number) => value is S
): AsyncIterableIterator<S>
export function filterAsyncIterable<T>(
  iterable: AsyncIterable<T>,
  predicate: (value: T, index: number) => boolean | PromiseLike<boolean>
): AsyncIterableIterator<T>
export function filterAsyncIterable<T>(
  iterable: AsyncIterable<T>,
  predicate: (value: T, index: number) => boolean | PromiseLike<boolean>
): AsyncIterableIterator<T> {
  return filterSequentially(iterable, predicate)
}

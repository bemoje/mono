import { filterSequentially } from '../internal/filterSequentially'

/**
 * Keeps the values the predicate holds for, lazily, one at a time as they are asked for.
 */
export function filterIterableAsync<T>(
  iterable: Iterable<T>,
  predicate: (value: T, index: number) => boolean | PromiseLike<boolean>
): AsyncIterableIterator<T> {
  return filterSequentially(iterable, predicate)
}

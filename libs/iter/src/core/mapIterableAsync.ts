import { mapSequentially } from '../internal/mapSequentially'

/**
 * Maps each value, lazily, one at a time as they are asked for.
 */
export function mapIterableAsync<T, R>(
  iterable: Iterable<T>,
  mapper: (value: T, index: number) => R | PromiseLike<R>
): AsyncIterableIterator<R> {
  return mapSequentially(iterable, mapper)
}

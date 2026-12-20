import { flatMapSequentially } from '../internal/flatMapSequentially'

/**
 * Maps each value to several and gives them one after another, lazily, one at a time as they are asked for.
 */
export function flatMapAsyncIterable<T, R>(
  iterable: AsyncIterable<T>,
  mapper: (value: T, index: number) => Iterable<R> | PromiseLike<Iterable<R>>
): AsyncIterableIterator<R> {
  return flatMapSequentially(iterable, mapper)
}

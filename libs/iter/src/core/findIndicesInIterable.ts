import { enumerate } from '../internal/enumerate'

/**
 * Every index the predicate holds for, lazily.
 */
export function* findIndicesInIterable<T>(
  iterable: Iterable<T>,
  predicate: (value: T, index: number) => boolean
): IterableIterator<number> {
  for (const [index, value] of enumerate(iterable)) {
    if (predicate(value, index)) {
      yield index
    }
  }
}

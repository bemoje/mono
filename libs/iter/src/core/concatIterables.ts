/**
 * The values of each, one after another, lazily.
 */
export function* concatIterables<T>(...iterables: Iterable<T>[]): IterableIterator<T> {
  for (const iterable of iterables) {
    yield* iterable
  }
}

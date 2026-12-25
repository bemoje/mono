/**
 * The values of each, one after another, lazily.
 */
export function concatIterables<T>(...iterables: Iterable<T>[]): IterableIterator<T>
export function concatIterables<T extends unknown[]>(
  ...iterables: { [I in keyof T]: Iterable<T[I]> }
): IterableIterator<T[number]>
export function* concatIterables(...iterables: Iterable<unknown>[]): IterableIterator<unknown> {
  for (const iterable of iterables) {
    yield* iterable
  }
}

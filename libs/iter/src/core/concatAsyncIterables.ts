/**
 * The values of each, sync or async, one after another, lazily, one at a time as they are asked for. Of a promise in a
 * sync iterable, what it resolves to.
 */
export function concatAsyncIterables<Iterables extends (AsyncIterable<unknown> | Iterable<unknown>)[]>(
  ...iterables: Iterables
): AsyncIterableIterator<YieldOf<Iterables[number]>>
export function concatAsyncIterables<T>(
  ...iterables: (AsyncIterable<T> | Iterable<T | PromiseLike<T>>)[]
): AsyncIterableIterator<T>
export async function* concatAsyncIterables(
  ...iterables: (AsyncIterable<unknown> | Iterable<unknown>)[]
): AsyncIterableIterator<unknown> {
  for (const iterable of iterables) {
    yield* iterable
  }
}

type YieldOf<Source> =
  Source extends AsyncIterable<infer T> ? T : Source extends Iterable<infer T> ? Awaited<T> : never

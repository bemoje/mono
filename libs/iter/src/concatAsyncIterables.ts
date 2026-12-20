import asyncConcat from 'iter-tools/methods/async-concat'

/**
 * The values of each, sync or async, one after another, lazily, one at a time as they are asked for.
 */
export function concatAsyncIterables<T>(
  ...iterables: (AsyncIterable<T> | Iterable<T>)[]
): AsyncIterableIterator<T> {
  return asyncConcat(...iterables)[Symbol.asyncIterator]()
}

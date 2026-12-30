import { reduceWithAsync } from '../internal/reduceWithAsync'

/**
 * Reduces to one value with an awaited reducer, one step after another. After a stop the input is read no further.
 */
export function reduceAsyncIterable<T>(
  iterable: AsyncIterable<T>,
  reducer: (accumulator: T, value: T, index: number, ctx: { stop: () => void }) => T | PromiseLike<T>
): Promise<T>
export function reduceAsyncIterable<T, R>(
  iterable: AsyncIterable<T>,
  reducer: (accumulator: R, value: T, index: number, ctx: { stop: () => void }) => R | PromiseLike<R>,
  initial: R
): Promise<R>
export async function reduceAsyncIterable<T, R>(
  iterable: AsyncIterable<T>,
  reducer: (accumulator: R, value: T, index: number, ctx: { stop: () => void }) => R | PromiseLike<R>,
  ...initial: [] | [R]
): Promise<R> {
  return await reduceWithAsync(enumerateAsync(iterable), reducer, initial)
}

async function* enumerateAsync<T>(iterable: AsyncIterable<T>): AsyncGenerator<[number, T]> {
  let index = 0
  for await (const value of iterable) {
    yield [index++, value]
  }
}

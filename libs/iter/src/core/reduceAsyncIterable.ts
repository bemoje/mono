import { reduceWithAsync } from '../internal/reduceWithAsync'
import asyncEnumerate from 'iter-tools/methods/async-enumerate'

/**
 * As `reduceArrayAsync`. After `ctx.stop()` the input is read no further.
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
  return await reduceWithAsync(asyncEnumerate(iterable), reducer, initial)
}

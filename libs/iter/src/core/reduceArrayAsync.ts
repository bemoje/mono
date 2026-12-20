import { presentEntries } from '../internal/presentEntries'
import { reduceWithAsync } from '../internal/reduceWithAsync'

/**
 * As `Array.prototype.reduce`, each reducer awaited before the next starts: with no first value, from the first
 * value on, and an empty input then rejects with a `TypeError`. After `ctx.stop()` no reducer starts, and the result is
 * what the last one gave.
 */
export function reduceArrayAsync<T>(
  array: readonly T[],
  reducer: (
    accumulator: T,
    value: T,
    index: number,
    array: readonly T[],
    ctx: { stop: () => void }
    // eslint-disable-next-line @typescript-eslint/max-params
  ) => T | PromiseLike<T>
): Promise<T>
export function reduceArrayAsync<T, R>(
  array: readonly T[],
  reducer: (
    accumulator: R,
    value: T,
    index: number,
    array: readonly T[],
    ctx: { stop: () => void }
    // eslint-disable-next-line @typescript-eslint/max-params
  ) => R | PromiseLike<R>,
  initial: R
): Promise<R>
export async function reduceArrayAsync<T, R>(
  array: readonly T[],
  reducer: (
    accumulator: R,
    value: T,
    index: number,
    array: readonly T[],
    ctx: { stop: () => void }
    // eslint-disable-next-line @typescript-eslint/max-params
  ) => R | PromiseLike<R>,
  ...initial: [] | [R]
): Promise<R> {
  return await reduceWithAsync(
    presentEntries(array),
    (accumulator, value, index, ctx) => {
      return reducer(accumulator, value, index, array, ctx)
    },
    initial
  )
}

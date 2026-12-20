import { reduceWithAsync } from '../internal/reduceWithAsync'
import { reverseIterable } from './reverseIterable'

/**
 * As `reduceArrayAsync`, of the values, from the last to the first.
 */
export function reduceRightSetAsync<T>(
  set: ReadonlySet<T>,
  // eslint-disable-next-line @typescript-eslint/max-params
  reducer: (accumulator: T, value: T, key: T, set: ReadonlySet<T>, ctx: { stop: () => void }) => T | PromiseLike<T>
): Promise<T>
export function reduceRightSetAsync<T, R>(
  set: ReadonlySet<T>,
  reducer: (
    accumulator: R,
    value: T,
    key: T,
    set: ReadonlySet<T>,
    ctx: { stop: () => void }
    // eslint-disable-next-line @typescript-eslint/max-params
  ) => R | PromiseLike<R>,
  initial: R
): Promise<R>
export async function reduceRightSetAsync<T, R>(
  set: ReadonlySet<T>,
  reducer: (
    accumulator: R,
    value: T,
    key: T,
    set: ReadonlySet<T>,
    ctx: { stop: () => void }
    // eslint-disable-next-line @typescript-eslint/max-params
  ) => R | PromiseLike<R>,
  ...initial: [] | [R]
): Promise<R> {
  return await reduceWithAsync(
    reverseIterable(set.entries()),
    (accumulator, value, key, ctx) => {
      return reducer(accumulator, value, key, set, ctx)
    },
    initial
  )
}

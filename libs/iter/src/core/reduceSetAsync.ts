import { reduceWithAsync } from '../internal/reduceWithAsync'

/**
 * As `reduceArrayAsync`, of the values.
 */
export function reduceSetAsync<T>(
  set: ReadonlySet<T>,
  // eslint-disable-next-line @typescript-eslint/max-params
  reducer: (accumulator: T, value: T, key: T, set: ReadonlySet<T>, ctx: { stop: () => void }) => T | PromiseLike<T>
): Promise<T>
export function reduceSetAsync<T, R>(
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
export async function reduceSetAsync<T, R>(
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
    set.entries(),
    (accumulator, value, key, ctx) => {
      return reducer(accumulator, value, key, set, ctx)
    },
    initial
  )
}

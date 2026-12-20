import { reduceWithAsync } from './internal/reduceWithAsync'

/**
 * As `reduceArrayAsync`, of the values of the pairs.
 */
export function reduceEntriesAsync<K, V>(
  entries: Iterable<readonly [K, V]>,
  reducer: (
    accumulator: V,
    value: V,
    key: K,
    entries: Iterable<readonly [K, V]>,
    ctx: { stop: () => void }
    // eslint-disable-next-line @typescript-eslint/max-params
  ) => V | PromiseLike<V>
): Promise<V>
export function reduceEntriesAsync<K, V, R>(
  entries: Iterable<readonly [K, V]>,
  reducer: (
    accumulator: R,
    value: V,
    key: K,
    entries: Iterable<readonly [K, V]>,
    ctx: { stop: () => void }
    // eslint-disable-next-line @typescript-eslint/max-params
  ) => R | PromiseLike<R>,
  initial: R
): Promise<R>
export async function reduceEntriesAsync<K, V, R>(
  entries: Iterable<readonly [K, V]>,
  reducer: (
    accumulator: R,
    value: V,
    key: K,
    entries: Iterable<readonly [K, V]>,
    ctx: { stop: () => void }
    // eslint-disable-next-line @typescript-eslint/max-params
  ) => R | PromiseLike<R>,
  ...initial: [] | [R]
): Promise<R> {
  return await reduceWithAsync(
    entries,
    (accumulator, value, key, ctx) => {
      return reducer(accumulator, value, key, entries, ctx)
    },
    initial
  )
}

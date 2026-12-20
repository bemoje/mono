import { reduceWithAsync } from './internal/reduceWithAsync'
import { reverseIterable } from './reverseIterable'

/**
 * As `reduceArrayAsync`, of the values of the pairs, from the last to the first.
 */
export function reduceRightEntriesAsync<K, V>(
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
export function reduceRightEntriesAsync<K, V, R>(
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
export async function reduceRightEntriesAsync<K, V, R>(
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
    reverseIterable(entries),
    (accumulator, value, key, ctx) => {
      return reducer(accumulator, value, key, entries, ctx)
    },
    initial
  )
}

import { reduceWithAsync } from '../internal/reduceWithAsync'

/**
 * As `reduceArrayAsync`, of the values.
 */
export function reduceMapAsync<K, V>(
  map: ReadonlyMap<K, V>,
  reducer: (
    accumulator: V,
    value: V,
    key: K,
    map: ReadonlyMap<K, V>,
    ctx: { stop: () => void }
    // eslint-disable-next-line @typescript-eslint/max-params
  ) => V | PromiseLike<V>
): Promise<V>
export function reduceMapAsync<K, V, R>(
  map: ReadonlyMap<K, V>,
  reducer: (
    accumulator: R,
    value: V,
    key: K,
    map: ReadonlyMap<K, V>,
    ctx: { stop: () => void }
    // eslint-disable-next-line @typescript-eslint/max-params
  ) => R | PromiseLike<R>,
  initial: R
): Promise<R>
export async function reduceMapAsync<K, V, R>(
  map: ReadonlyMap<K, V>,
  reducer: (
    accumulator: R,
    value: V,
    key: K,
    map: ReadonlyMap<K, V>,
    ctx: { stop: () => void }
    // eslint-disable-next-line @typescript-eslint/max-params
  ) => R | PromiseLike<R>,
  ...initial: [] | [R]
): Promise<R> {
  return await reduceWithAsync(
    map,
    (accumulator, value, key, ctx) => {
      return reducer(accumulator, value, key, map, ctx)
    },
    initial
  )
}

import { stopContext } from './stopContext'

/**
 * Reduces the values of the pairs, from `initial[0]` when given, else from the first value, awaiting each reducer
 * before the next starts. An empty input with no first value rejects with a `TypeError`. After a stop no reducer
 * starts and the input is read no further.
 */
export async function reduceWithAsync<K, V, R>(
  entries: AsyncIterable<readonly [K, V]> | Iterable<readonly [K, V]>,
  reducer: (accumulator: R, value: V, key: K, ctx: { stop: () => void }) => R | PromiseLike<R>,
  initial: readonly [] | readonly [R]
): Promise<R> {
  const { ctx, isStopped } = stopContext()
  let isStarted = initial.length === 1
  // The casts hold: with no first value, the first value is the accumulator
  // before it is read, and R is V (overloads)
  let accumulator = initial[0] as R
  for await (const [key, value] of entries) {
    accumulator = isStarted ? await reducer(accumulator, value, key, ctx) : (value as unknown as R)
    isStarted = true
    if (isStopped()) {
      break
    }
  }
  if (!isStarted) {
    throw new TypeError('Reduce of an empty input with no first value.')
  }
  return accumulator
}

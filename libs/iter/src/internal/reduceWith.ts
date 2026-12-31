/**
 * Reduces the values of the pairs, from `initial[0]` when given, else from the first value. With none, an empty
 * input throws a `TypeError`. A first value of `undefined` is a first value.
 */
export function reduceWith<K, V, R>(
  entries: Iterable<readonly [K, V]>,
  reducer: (accumulator: R, value: V, key: K) => R,
  initial: readonly [] | readonly [R]
): R {
  let isStarted = initial.length === 1
  // The casts hold: with no first value, the first value is the accumulator
  // before it is read, and R is V (overloads)
  let accumulator = initial[0] as R
  for (const [key, value] of entries) {
    accumulator = isStarted ? reducer(accumulator, value, key) : (value as unknown as R)
    isStarted = true
  }
  if (!isStarted) {
    throw new TypeError('Reduce of an empty input with no first value.')
  }
  return accumulator
}

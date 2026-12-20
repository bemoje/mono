/**
 * The key of the first pair whose value is `===` the value, as `Array.prototype.indexOf` compares: `NaN` is never
 * found. `undefined` when none is. Reads no further once it is found.
 */
export function keyHolding<K, V>(pairs: Iterable<readonly [K, V]>, value: V): K | undefined {
  for (const [key, candidate] of pairs) {
    if (candidate === value) {
      return key
    }
  }
  return undefined
}

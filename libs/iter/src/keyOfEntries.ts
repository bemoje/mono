import { findInIterable } from './findInIterable'

/**
 * The key of the first pair whose value is `===` the value, as `Array.prototype.indexOf` compares: `NaN` is never
 * found. `undefined` when none is.
 */
export function keyOfEntries<K, V>(entries: Iterable<readonly [K, V]>, value: V): K | undefined {
  const pair = findInIterable(entries, ([, candidate]) => {
    return candidate === value
  })
  return pair?.[0]
}

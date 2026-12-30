import type { Callback } from './Callback'
import type { Pair } from './Pair'

/**
 * A callback that takes the key first, `(key, value, collection, ctx)`, as one that an array or iterable form
 * calls with a pair.
 */
export function onPairKey(
  callback: Callback,
  collection: object
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- what the callback gives
): (pair: Pair, ...rest: unknown[]) => any {
  return ([key, value], _index, _pairs, ...ctx) => {
    return callback(key, value, collection, ...ctx)
  }
}

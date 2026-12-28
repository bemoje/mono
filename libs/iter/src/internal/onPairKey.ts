import type { Callback } from './Callback'
import type { Pair } from './Pair'

/** As `onPair`, for a callback that takes the key first: `(key, value, collection, ctx)`. */
export function onPairKey(
  callback: Callback,
  collection: object
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- what the callback gives
): (pair: Pair, ...rest: unknown[]) => any {
  return ([key, value], _index, _pairs, ...ctx) => {
    return callback(key, value, collection, ...ctx)
  }
}

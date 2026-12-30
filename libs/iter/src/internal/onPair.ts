import type { Callback } from './Callback'
import type { Pair } from './Pair'

/**
 * A callback `(value, key, collection, ctx)` as one that an array or iterable form calls with a pair. The context
 * is handed on only when the form gives one, after the index and the pairs.
 */
export function onPair(
  callback: Callback,
  collection: object
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- what the callback gives
): (pair: Pair, ...rest: unknown[]) => any {
  return ([key, value], _index, _pairs, ...ctx) => {
    return callback(value, key, collection, ...ctx)
  }
}

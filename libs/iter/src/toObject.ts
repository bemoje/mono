import type { AnyOnly } from './internal/AnyOnly'
import type { Subset } from './internal/Subset'
import { objectOf } from './internal/objectOf'

/**
 * An object of the pairs, a later key over an earlier one. Each key is an own key: a `__proto__` key never sets the
 * prototype.
 */
export function toObject<T>(pairs: AnyOnly<T>): Record<string, T>
export function toObject<K extends PropertyKey, P extends readonly [K, unknown]>(
  pairs: Iterable<P & readonly [K, unknown]>
): ObjectOfPairs<P>
export function toObject<P extends readonly [unknown, unknown]>(pairs: Iterable<P>): ObjectOfPairs<P>
export function toObject(pairs: Iterable<readonly [PropertyKey, unknown]>): object {
  // Object.fromEntries makes any key a property key, as the overloads promise
  return objectOf(pairs)
}

/** Which of the pairs are there is not known, so no named key is sure to be. */
type ObjectOfPairs<P extends readonly [unknown, unknown]> = Subset<{ [Pair in P as KeyName<Pair[0]>]: Pair[1] }>
type KeyName<K> = K extends PropertyKey ? K : string

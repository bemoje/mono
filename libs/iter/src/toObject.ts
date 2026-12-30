import type { AnyOnly } from './internal/AnyOnly'
import type { ObjectOfPairs } from './internal/ObjectOfPairs'
import { assertIterable } from './internal/assertIterable'
import { objectOf } from './internal/objectOf'

/**
 * An object of the pairs, a later key over an earlier one. Each key is an own key: a `'__proto__'` key never sets
 * the prototype.
 */
export function toObject<T>(pairs: AnyOnly<T>): Record<string, T>
export function toObject<K extends PropertyKey, P extends readonly [K, unknown]>(
  pairs: Iterable<P & readonly [K, unknown]>
): ObjectOfPairs<P>
export function toObject<P extends readonly [unknown, unknown]>(pairs: Iterable<P>): ObjectOfPairs<P>
export function toObject(pairs: Iterable<readonly [PropertyKey, unknown]>): object {
  assertIterable('toObject', pairs)
  // Object.fromEntries makes any key a property key, as the overloads promise
  return objectOf(pairs)
}

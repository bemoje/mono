import { keyOfEntries } from './keyOfEntries'
import { reverseIterable } from './reverseIterable'

/**
 * The key of the last pair whose value is `===` the value, or `undefined`. As `keyOfEntries`.
 */
export function lastKeyOfEntries<K, V>(entries: Iterable<readonly [K, V]>, value: V): K | undefined {
  return keyOfEntries(reverseIterable(entries), value)
}

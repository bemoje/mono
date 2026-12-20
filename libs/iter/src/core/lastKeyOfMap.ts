import { keyHolding } from '../internal/keyHolding'
import { reverseIterable } from './reverseIterable'

/**
 * The last key whose value is `===` the value, or `undefined`.
 */
export function lastKeyOfMap<K, V>(map: ReadonlyMap<K, V>, value: V): K | undefined {
  return keyHolding(reverseIterable(map), value)
}

import { keyHolding } from '../internal/keyHolding'

/**
 * The first key whose value is `===` the value, or `undefined`.
 */
export function keyOfMap<K, V>(map: ReadonlyMap<K, V>, value: V): K | undefined {
  return keyHolding(map, value)
}

import { keyHolding } from '../internal/keyHolding'
import { pairsOfObject } from '../internal/pairsOfObject'

/**
 * The first own string key whose value is `===` the value, or `undefined`.
 */
export function keyOfObject<T extends object>(
  object: T,
  value: T[keyof T & string]
): (keyof T & string) | undefined {
  return keyHolding(pairsOfObject(object), value)
}

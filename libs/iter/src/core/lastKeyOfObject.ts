import { keyHolding } from '../internal/keyHolding'
import { pairsOfObject } from '../internal/pairsOfObject'
import { reverseIterable } from './reverseIterable'

/**
 * The last own string key whose value is `===` the value, or `undefined`.
 */
export function lastKeyOfObject<T extends object>(
  object: T,
  value: T[keyof T & string]
): (keyof T & string) | undefined {
  return keyHolding(reverseIterable(pairsOfObject(object)), value)
}

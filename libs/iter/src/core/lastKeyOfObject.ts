import { lastKeyOfEntries } from './lastKeyOfEntries'
import { pairsOfObject } from '../internal/pairsOfObject'

/**
 * The last own string key whose value is `===` the value, or `undefined`. As `keyOfEntries`.
 */
export function lastKeyOfObject<T extends object>(
  object: T,
  value: T[keyof T & string]
): (keyof T & string) | undefined {
  return lastKeyOfEntries(pairsOfObject(object), value)
}

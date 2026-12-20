import { keyOfEntries } from './keyOfEntries'
import { pairsOfObject } from '../internal/pairsOfObject'

/**
 * The first own string key whose value is `===` the value, or `undefined`. As `keyOfEntries`.
 */
export function keyOfObject<T extends object>(
  object: T,
  value: T[keyof T & string]
): (keyof T & string) | undefined {
  return keyOfEntries(pairsOfObject(object), value)
}

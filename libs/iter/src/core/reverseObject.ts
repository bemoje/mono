import { objectOf } from '../internal/objectOf'
import { pairsOfObject } from '../internal/pairsOfObject'
import { reverseIterable } from './reverseIterable'

/**
 * The own string-keyed properties in the opposite order. Keys that look like whole numbers still come first, in rising
 * order: the language orders them so.
 */
export function reverseObject<T extends object>(object: T): T {
  return objectOf(reverseIterable(pairsOfObject(object))) as T
}

import { concatIterables } from './concatIterables'
import { objectOf } from '../internal/objectOf'
import { pairsOfObject } from '../internal/pairsOfObject'

/**
 * The own string-keyed properties of each, one after another, in a new object. A later key is over an earlier one, and
 * keeps the earlier one's place. Keys that look like whole numbers still come first, in rising order: the language
 * orders them so. Typed `A & B`, as `Object.assign`: a key both have with different types is `never`.
 */
export function concatObjects<A extends object, B extends object>(
  first: A,
  second: B
): { [K in keyof (A & B)]: (A & B)[K] }
export function concatObjects<A extends object, B extends object, C extends object>(
  first: A,
  second: B,
  third: C
): { [K in keyof (A & B & C)]: (A & B & C)[K] }
export function concatObjects<T extends object>(...objects: T[]): T
export function concatObjects(...objects: object[]): object {
  const pairs = objects.map((object) => {
    return pairsOfObject(object)
  })
  return objectOf(concatIterables(...pairs))
}

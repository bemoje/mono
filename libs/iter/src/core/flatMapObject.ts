import { flatMapIterable } from './flatMapIterable'
import { objectOf } from '../internal/objectOf'
import { pairsOfObject } from '../internal/pairsOfObject'

/**
 * Maps each own string-keyed property to several properties. A later key is over an earlier one.
 */
export function flatMapObject<T extends object, K2 extends PropertyKey, V2>(
  object: T,
  mapper: (value: T[keyof T & string], key: keyof T & string, object: T) => Iterable<readonly [K2, V2]>
): { [K in K2]: V2 } {
  return objectOf(
    flatMapIterable(pairsOfObject(object), ([key, value]) => {
      return mapper(value, key, object)
    })
  )
}

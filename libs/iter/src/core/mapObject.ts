import { mapEntries } from './mapEntries'
import { objectOf } from '../internal/objectOf'
import { pairsOfObject } from '../internal/pairsOfObject'

/**
 * Maps the value of each own string-keyed property and keeps its key.
 */
export function mapObject<T extends object, R>(
  object: T,
  mapper: (value: T[keyof T & string], key: keyof T & string, object: T) => R
): { [K in keyof T & string]: R } {
  const pairs = mapEntries(pairsOfObject(object), (value, key) => {
    return mapper(value, key, object)
  })
  return objectOf(pairs)
}

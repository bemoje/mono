import type { StringKeyOf } from '@bemoje/types/StringKeyOf'
import type { ValueOf } from '@bemoje/types/ValueOf'
import { keysOf } from './keysOf'

/**
 * Filter an object's own enumerable properties by predicate.
 */
export function filterObject<T extends object, V2 extends ValueOf<T>>(
  obj: T,
  predicate: (value: ValueOf<T>, key: StringKeyOf<T>, obj: T) => value is V2
): Partial<Record<keyof T, V2>>
export function filterObject<T extends object>(
  obj: T,
  predicate: (value: ValueOf<T>, key: StringKeyOf<T>, obj: T) => boolean
): T
export function filterObject<T extends object>(
  obj: T,
  predicate: (value: ValueOf<T>, key: StringKeyOf<T>, obj: T) => boolean
): T {
  const accum = {} as T
  for (const key of keysOf(obj)) {
    if (predicate(obj[key], key, obj)) {
      accum[key] = obj[key]
    }
  }
  return accum
}

import { omitValues } from './omitValues'

/**
 * Returns a shallow copy of a given object without the properties whose value is `undefined`.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function omitUndefined<T extends Record<string, any>>(obj: T) {
  return omitValues(obj, [undefined])
}

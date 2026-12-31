import type { OmitValues } from '@bemoje/types/OmitValues'
import { omitValues } from './omitValues'

/**
 * Returns a shallow copy of a plain object without the properties whose value is `undefined`.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function omitUndefined<T extends Record<string, any>>(
  obj: T & { [Symbol.iterator]?: never; [Symbol.toStringTag]?: never }
): OmitValues<T, undefined> {
  return omitValues<T, undefined>(obj, [undefined])
}

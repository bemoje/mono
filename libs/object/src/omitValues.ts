import { omitBy } from 'es-toolkit/object/omitBy'
import type { OmitValues } from '@bemoje/types/OmitValues'

/**
 * Returns a shallow copy of a given object without the properties whose value is one of the given values.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function omitValues<T extends Record<string, any>, const V>(
  obj: T,
  values: readonly V[]
): OmitValues<T, V> {
  return omitBy(obj, (v) => {
    return values.includes(v)
  }) as OmitValues<T, V>
}

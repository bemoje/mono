import type { OmitValues } from '@bemoje/types/OmitValues'

/**
 * Returns a shallow copy of a given object without the properties whose value is one of the given values.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function omitValues<T extends Record<string, any>, const V>(
  obj: T,
  values: readonly V[]
): OmitValues<T, V> {
  const kept = Object.entries(obj).filter(([, value]) => {
    return !values.includes(value)
  })
  // the compiler cannot tell which entries are left: the tests hold the type and the function against each other
  return Object.fromEntries(kept) as OmitValues<T, V>
}

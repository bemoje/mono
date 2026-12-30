import type { OmitValues } from '@bemoje/types/OmitValues'
import { filterKeys } from '@bemoje/iter/filterKeys'

/**
 * Returns a shallow copy of a plain object without the properties whose value is one of the given values.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function omitValues<T extends Record<string, any>, const V>(
  obj: T & { [Symbol.iterator]?: never; [Symbol.toStringTag]?: never },
  values: readonly V[]
): OmitValues<T, V> {
  const kept = filterKeys(obj as Record<string, unknown>, (_key, value) => {
    return !(values as readonly unknown[]).includes(value)
  })
  // the compiler cannot tell which entries are left: the tests hold the type
  // and the function against each other
  return kept as OmitValues<T, V>
}

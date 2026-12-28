import type { CamelCasedProperties } from 'type-fest'
import { camelCase } from 'es-toolkit/string/camelCase'
import { mapKeys } from '@bemoje/iter/mapKeys'

/**
 * A copy of an object with its own enumerable string keys in camel case, as `camelCase` of es-toolkit writes them.
 * Of keys that become the same, the value of the last wins.
 *
 * The type differs for non-ASCII symbols, emoji and letters without case: `'Area m²'` becomes `areaM`, typed `areaM²`.
 *
 * @example
 * camelCaseKeys({ 'one two': 'str', n: 5 }) // { oneTwo: string; n: number }
 */
export function camelCaseKeys<T extends object>(
  obj: T & { [Symbol.iterator]?: never; [Symbol.toStringTag]?: never }
): CamelCasedProperties<T, { splitOnNumbers: true; preserveLeadingUnderscores: false }> {
  const result = mapKeys(obj, (key) => {
    return camelCase(key)
  })
  // the compiler cannot tell the keys that camelCase makes: the tests hold the type and the function against each other
  return result as CamelCasedProperties<T, { splitOnNumbers: true; preserveLeadingUnderscores: false }>
}

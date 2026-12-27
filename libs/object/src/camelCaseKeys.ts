import type { CamelCasedProperties } from 'type-fest'
import { camelCase } from 'es-toolkit/string/camelCase'
import { mapKeys } from 'es-toolkit/object/mapKeys'

/**
 * A copy of an object with its own enumerable string keys in camel case, as `camelCase` of es-toolkit writes them.
 * Of keys that become the same, the value of the last wins.
 *
 * The type differs for non-ASCII symbols, emoji and letters without case: `'Area m²'` becomes `areaM`, typed `areaM²`.
 *
 * @example
 * camelCaseKeys({ 'Berth length': 12, 'Member no.': 7 }) // { berthLength: 12, memberNo: 7 }
 */
export function camelCaseKeys<T extends object>(
  obj: T & { [Symbol.iterator]?: never }
  // the options with which the type splits words as the function does
): CamelCasedProperties<T, { splitOnNumbers: true; preserveLeadingUnderscores: false }> {
  const result = mapKeys(obj, (_value, key) => {
    return camelCase(key)
  })
  // the compiler cannot tell the keys that camelCase makes: the tests hold the type and the function against each other
  return result as CamelCasedProperties<T, { splitOnNumbers: true; preserveLeadingUnderscores: false }>
}

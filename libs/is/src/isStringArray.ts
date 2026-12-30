import { isEveryElement } from './internal/isEveryElement'
import { isString } from 'es-toolkit/predicate/isString'

/**
 * Determine whether the input is a string array.
 */
export function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && isEveryElement(value, isString)
}

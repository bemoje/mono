import type { Options } from '../../types/Options'
import { isNotNil } from 'es-toolkit/predicate/isNotNil'
import { uniq } from 'es-toolkit/array/uniq'

/** Joins the values of `before` and of `value` into one list, without a value twice. */
export function addedTo(before: Options[string], value: Options[string]): Options[string] {
  // both are values of one option, so they have one type
  return uniq([before, value].flat().filter(isNotNil)) as string[]
}

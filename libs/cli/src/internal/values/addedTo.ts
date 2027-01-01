import type { Options } from '../../types/Options'
import { isNotNil } from 'es-toolkit/predicate/isNotNil'
import { uniq } from 'es-toolkit/array/uniq'

/** A list with the values of another after its own, no value twice. */
export function addedTo(before: Options[string], value: Options[string]): Options[string] {
  // the values of one option are of one type
  return uniq([before, value].flat().filter(isNotNil)) as string[]
}

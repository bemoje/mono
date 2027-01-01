import type { Option } from '../../types/Option'
import type { Options } from '../../types/Options'
import { uniq } from 'es-toolkit/array/uniq'

/** The value of an option: of a list that adds, its default comes first, and no value is in it twice */
export function afterDefault({ addsToDefault, defaultValue }: Option, value: Options[string]): Options[string] {
  if (!addsToDefault || !Array.isArray(value)) {
    return value
  }
  // the values and the default of one option are of one type
  const before = (defaultValue ?? []) as (string | number)[]
  return uniq([...before, ...value]) as string[] | number[]
}

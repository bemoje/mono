import type { Options } from '../../src/types/Options'
import type { ValueSource } from '../../src/types/ValueSource'

/** A value source that answers with what the record has by the name of the option. */
export function recordSource(
  name: string,
  values: Options,
  settings: Pick<ValueSource, 'replacesDefault' | 'hidesValue'> = {}
): ValueSource {
  return {
    ...settings,
    name,
    valueFor: (option) => {
      return Object.hasOwn(values, option.name) ? values[option.name] : undefined
    },
  }
}

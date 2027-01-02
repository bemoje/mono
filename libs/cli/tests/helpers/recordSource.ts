import type { Options } from '../../src/types/Options'
import type { ValueSource } from '../../src/types/ValueSource'

/** Creates a value source that has the values of a record, by the name of the option. */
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

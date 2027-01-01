import type { DefaultValues } from './DefaultValues'
import type { Option } from '@bemoje/cli/Option'
import { readDefaultValues } from './readDefaultValues'
import { valueWithoutDefault } from './valueWithoutDefault'

/**
 * The default that holds now of each option without the environment, in the shape that a config sets it: what the
 * config sets, as the option keeps it, else that of the app. A flag without one is off, a list empty, and what else has
 * none is left out, as JSON has no word for it.
 */
export function defaultValuesOf(
  commands: ReadonlyMap<string, readonly Option[]>,
  defaults: DefaultValues = {}
): DefaultValues {
  const configured = new Map(
    readDefaultValues(commands, defaults).map(({ option, value }) => {
      return [option, value]
    })
  )
  const entryOf = (option: Option): [string, DefaultValues[string][string]][] => {
    const value = configured.get(option) ?? option.defaultValue ?? valueWithoutDefault(option)
    return value === undefined ? [] : [[option.name, value]]
  }
  return Object.fromEntries(
    [...commands].map(([key, options]) => {
      return [key, Object.fromEntries(options.flatMap(entryOf))]
    })
  )
}

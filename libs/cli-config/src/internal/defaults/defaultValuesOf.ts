import type { CommandWithDefaults } from './CommandWithDefaults'
import type { DefaultValues } from './DefaultValues'
import type { Option } from '@bemoje/cli/Option'
import { configuredValueOf } from './configuredValueOf'
import { mapValues } from 'es-toolkit/object/mapValues'
import { parseDefaultValues } from './parseDefaultValues'
import { valueWithoutDefault } from './valueWithoutDefault'

/**
 * The default that holds now on each command of each of its options without the environment, in the shape that a config
 * sets it: what the config sets, as the option keeps it, else that of the app. A flag without one is off, a list empty,
 * and what else has none is left out, as JSON has no word for it.
 */
export function defaultValuesOf(
  commands: ReadonlyMap<string, CommandWithDefaults>,
  defaults: DefaultValues = {}
): DefaultValues {
  const normalized = normalizedDefaults(commands, defaults)
  return Object.fromEntries(
    [...commands].map(([key, { cmd, options }]) => {
      const entries = options.flatMap((option): [string, DefaultValues[string][string]][] => {
        const value = valueOn(cmd, option, normalized)
        return value === undefined ? [] : [[option.name, value]]
      })
      return [key, Object.fromEntries(entries)]
    })
  )
}

// the defaults of the config, each value as its option keeps it
function normalizedDefaults(
  commands: ReadonlyMap<string, CommandWithDefaults>,
  defaults: DefaultValues
): DefaultValues {
  const normalized = mapValues(defaults, (section) => {
    return { ...section }
  })
  for (const { place, value } of parseDefaultValues(commands, defaults)) {
    const [, key, name] = place
    normalized[key][name] = value
  }
  return normalized
}

function valueOn(
  cmd: CommandWithDefaults['cmd'],
  option: Option,
  defaults: DefaultValues
): DefaultValues[string][string] | undefined {
  return configuredValueOf(option, cmd, defaults) ?? option.defaultValue ?? valueWithoutDefault(option)
}

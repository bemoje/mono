import type { CommandWithDefaults } from './CommandWithDefaults'
import type { DefaultValues } from './DefaultValues'
import type { Option } from '@bemoje/cli/Option'
import { configuredValueOf } from './configuredValueOf'
import { mapValues } from 'es-toolkit/object/mapValues'
import { parseDefaultValues } from './parseDefaultValues'
import { valueWithoutDefault } from './valueWithoutDefault'

/**
 * Lists the default that each configurable option has now on each command, in the form of the defaults in a config.
 * `config defaults` prints this, so that the user can copy a line into the config.
 *
 * A default in the config wins over the default of the app, and is normalized as the option does it. Environment
 * variables do not count. A flag without a default is `false`, and a list without one is empty. Any other option
 * without a default is left out.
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

// this normalizes each default in the config as its option does it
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

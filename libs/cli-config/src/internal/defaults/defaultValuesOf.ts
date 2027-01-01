import type { CommandWithDefaults } from './CommandWithDefaults'
import type { DefaultValues } from './DefaultValues'
import type { Option } from '@bemoje/cli/Option'
import { configuredValueOf } from './configuredValueOf'
import { mapValues } from 'es-toolkit/object/mapValues'
import { readDefaultValues } from './readDefaultValues'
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
  const kept = asKept(commands, defaults)
  return Object.fromEntries(
    [...commands].map(([key, { cmd, options }]) => {
      const entries = options.flatMap((option): [string, DefaultValues[string][string]][] => {
        const value = valueOn(cmd, option, kept)
        return value === undefined ? [] : [[option.name, value]]
      })
      return [key, Object.fromEntries(entries)]
    })
  )
}

// the defaults of the config, each value as its option keeps it
function asKept(commands: ReadonlyMap<string, CommandWithDefaults>, defaults: DefaultValues): DefaultValues {
  const kept = mapValues(defaults, (part) => {
    return { ...part }
  })
  for (const { place, value } of readDefaultValues(commands, defaults)) {
    const [, key, name] = place
    kept[key][name] = value
  }
  return kept
}

function valueOn(
  cmd: CommandWithDefaults['cmd'],
  option: Option,
  defaults: DefaultValues
): DefaultValues[string][string] | undefined {
  return configuredValueOf(option, cmd, defaults) ?? option.defaultValue ?? valueWithoutDefault(option)
}

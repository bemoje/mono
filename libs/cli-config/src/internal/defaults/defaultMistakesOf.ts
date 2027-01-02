import type { CommandWithDefaults } from './CommandWithDefaults'
import type { ConfigMistake } from '../../types/ConfigMistake'
import type { DefaultValues } from './DefaultValues'
import { parseDefaultValues } from './parseDefaultValues'

/** What the command line would refuse of the defaults of a config. */
export function defaultMistakesOf(
  commands: ReadonlyMap<string, CommandWithDefaults>,
  defaults: DefaultValues
): ConfigMistake[] {
  return parseDefaultValues(commands, defaults).flatMap(({ place, messages }) => {
    return messages.map((message) => {
      return { place, message }
    })
  })
}

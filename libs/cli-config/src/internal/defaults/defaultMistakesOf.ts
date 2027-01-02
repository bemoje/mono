import type { CommandWithDefaults } from './CommandWithDefaults'
import type { ConfigMistake } from '../../types/ConfigMistake'
import type { DefaultValues } from './DefaultValues'
import { parseDefaultValues } from './parseDefaultValues'

/**
 * Lists the mistakes that the defaults of a config have when they are parsed as if the user typed them, such as a value
 * that is not among the choices.
 */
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

import { Command } from '@bemoje/cli/Command'
import type { Option } from '@bemoje/cli/Option'
import { addNamesOption } from './addNamesOption'

/** The option that names presets, on its own: to read words by. */
export function namesOptionOf(names: readonly string[]): Option {
  const command = new Command('presets')
  addNamesOption(command, names)
  // there is one: it was just added
  return command.options.at(-1)!
}

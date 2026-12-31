import { Command } from '@bemoje/cli/Command'
import { addSearchOptions } from './addSearchOptions'

/** The search command with only the options that the prompt and a preset take, for where the command line is not at hand. */
export function createSearchCommand(): Command {
  const command = addSearchOptions(new Command('search'))
  command.options = command.options.filter((option) => {
    return !option.builtin
  })
  return command
}

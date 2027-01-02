import type { ICommand } from '@bemoje/cli/ICommand'
import type { Option } from '@bemoje/cli/Option'
import { getCommandOptions } from '@bemoje/cli/getCommandOptions'

// this is for a command with subcommands. It has no such option, but a preset
// that is saved for it can name other presets
const OF_A_GROUP: Readonly<Option> = {
  type: 'string',
  flags: '-p, --presets <names...>',
  short: 'p',
  long: 'presets',
  name: 'presets',
  argName: 'names',
  variadic: true,
}

/**
 * Gives the option `--presets` of a command. For a command that does not have it, this is an option of the same form,
 * so that its presets can be parsed.
 */
export function presetsOptionOf(cmd: ICommand): Option {
  const declared = getCommandOptions(cmd).find(({ long }) => {
    return long === 'presets'
  })
  return declared ?? OF_A_GROUP
}

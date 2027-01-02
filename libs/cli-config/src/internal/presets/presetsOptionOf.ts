import type { ICommand } from '@bemoje/cli/ICommand'
import type { Option } from '@bemoje/cli/Option'
import { getCommandOptions } from '@bemoje/cli/getCommandOptions'

// of a command with subcommands, which runs nothing and whose presets may name
// others too
const OF_A_GROUP: Readonly<Option> = {
  type: 'string',
  flags: '-p, --presets <names...>',
  short: 'p',
  long: 'presets',
  name: 'presets',
  argName: 'names',
  variadic: true,
}

/** `--presets` as the command has it. */
export function presetsOptionOf(cmd: ICommand): Option {
  const declared = getCommandOptions(cmd).find(({ long }) => {
    return long === 'presets'
  })
  return declared ?? OF_A_GROUP
}

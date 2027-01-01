import type { ICommand } from '@bemoje/cli/ICommand'
import type { Option } from '@bemoje/cli/Option'
import { getCommandOptions } from '@bemoje/cli/getCommandOptions'

/** `--presets` as the command has it: an option of the root, which every command has. */
export function presetsOptionOf(cmd: ICommand): Option {
  return getCommandOptions(cmd).find(({ long }) => {
    return long === 'presets'
  })!
}

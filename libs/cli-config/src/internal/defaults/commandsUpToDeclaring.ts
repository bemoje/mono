import type { ICommand } from '@bemoje/cli/ICommand'
import type { Option } from '@bemoje/cli/Option'
import { findDeclaringCommand } from '@bemoje/cli/findDeclaringCommand'
import { getCommandAndAncestors } from '@bemoje/cli/getCommandAndAncestors'

/**
 * Lists the commands whose section of the defaults can set an option on a command, the nearest first. These are the
 * command `cmd`, and the commands above it up to the command that declares the option.
 */
export function commandsUpToDeclaring(option: Option, cmd: ICommand): ICommand[] {
  const line = getCommandAndAncestors(cmd)
  // this is never undefined, because the command has the option
  const declaring = findDeclaringCommand(option, cmd)!
  return line.slice(0, line.indexOf(declaring) + 1)
}

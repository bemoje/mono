import type { ICommand } from '@bemoje/cli/ICommand'
import type { Option } from '@bemoje/cli/Option'
import { findDeclaringCommand } from '@bemoje/cli/findDeclaringCommand'
import { getCommandAndAncestors } from '@bemoje/cli/getCommandAndAncestors'

/**
 * The commands whose parts of the defaults set the option on the command, the nearest first: from the command up to the
 * one that declared the option.
 */
export function commandsUpToDeclaring(option: Option, cmd: ICommand): ICommand[] {
  const line = getCommandAndAncestors(cmd)
  // there is one: the option is of the command
  const declaring = findDeclaringCommand(option, cmd)!
  return line.slice(0, line.indexOf(declaring) + 1)
}

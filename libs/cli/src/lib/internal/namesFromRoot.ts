import type { ICommand } from '../../types/ICommand'
import { getCommandAndAncestors } from '../../getCommandAndAncestors'

/** The names of the commands from the root down to the command, as they are written to call it */
export function namesFromRoot(cmd: ICommand): string[] {
  return getCommandAndAncestors(cmd)
    .map((command) => {
      return command.name
    })
    .reverse()
}

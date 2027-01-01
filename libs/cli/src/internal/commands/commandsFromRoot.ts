import type { ICommand } from '../../types/ICommand'
import { getCommandAndAncestors } from '../../getCommandAndAncestors'

/** The commands from the root down to the command, itself the last. */
export function commandsFromRoot<C extends ICommand>(cmd: C): C[] {
  // typed as the command is: its ancestors are of the same class
  return getCommandAndAncestors(cmd).reverse() as C[]
}

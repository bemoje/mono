import type { ICommand } from '../../types/ICommand'
import { getCommandAndAncestors } from '../../getCommandAndAncestors'

/** Lists the commands from the root down to a command, which is the last. */
export function commandsFromRoot<C extends ICommand>(cmd: C): C[] {
  // the commands above are of the same class, so they have the type of `cmd`
  return getCommandAndAncestors(cmd).reverse() as C[]
}

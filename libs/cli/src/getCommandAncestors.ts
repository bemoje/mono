import type { ICommand } from './types/ICommand'
import { getCommandAndAncestors } from './getCommandAndAncestors'

/** List the commands above a command, its parent first and the root last. */
export function getCommandAncestors<C extends ICommand>(cmd: C): C[] {
  // the commands above are of the same class, so they have the type of `cmd`
  return getCommandAndAncestors(cmd).slice(1) as C[]
}

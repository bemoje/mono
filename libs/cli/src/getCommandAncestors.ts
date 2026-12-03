import type { ICommand } from './types/ICommand'
import { getCommandAndAncestors } from './getCommandAndAncestors'

/**
 * Returns all ancestor commands excluding this command
 */
export function getCommandAncestors<C extends ICommand>(cmd: C) {
  return getCommandAndAncestors(cmd).slice(1) as C[]
}

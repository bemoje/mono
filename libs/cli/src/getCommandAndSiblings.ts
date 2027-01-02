import type { ICommand } from './types/ICommand'
import { valuesOf } from '@bemoje/iter/valuesOf'

/**
 * List the subcommands of the parent of a command, which include the command itself. For the root, the list has only
 * the root.
 */
export function getCommandAndSiblings<C extends ICommand>(cmd: C): ICommand[] {
  return cmd.parent ? valuesOf(cmd.parent.commands) : [cmd]
}

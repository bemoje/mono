import type { ICommand } from './types/ICommand'
import { valuesOf } from '@bemoje/object/valuesOf'

/**
 * Returns all sibling commands of the given command, including the command itself if it has a parent
 */
export function getCommandAndSiblings<C extends ICommand>(cmd: C) {
  return cmd.parent ? valuesOf(cmd.parent.commands) : [cmd]
}

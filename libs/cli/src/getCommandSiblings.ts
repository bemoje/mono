import type { ICommand } from './types/ICommand'
import { valuesOf } from '@bemoje/object/valuesOf'

/**
 * Returns all sibling commands of the given command, excluding the command itself.
 */
export function getCommandSiblings<C extends ICommand>(cmd: C): ICommand[] {
  return cmd.parent
    ? valuesOf(cmd.parent.commands).filter((c) => {
        return c !== cmd
      })
    : []
}

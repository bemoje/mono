import type { ICommand } from './types/ICommand'
import { valuesOf } from '@bemoje/iter/valuesOf'

/** List the other subcommands of the parent of a command. The list is empty for the root. */
export function getCommandSiblings<C extends ICommand>(cmd: C): ICommand[] {
  return cmd.parent
    ? valuesOf(cmd.parent.commands).filter((c) => {
        return c !== cmd
      })
    : []
}

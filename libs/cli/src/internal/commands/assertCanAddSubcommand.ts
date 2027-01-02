import type { AnyCommand } from './AnyCommand'
import type { ICommand } from '../../types/ICommand'
import { findCommand } from '../../findCommand'
import { namesFromRoot } from './namesFromRoot'
import { valuesOf } from '@bemoje/iter/valuesOf'

/**
 * Checks that a command can have a subcommand of this name.
 *
 * @throws When the `parent` has arguments or an action, or a subcommand with the `name` as its name or alias.
 */
export function assertCanAddSubcommand(parent: AnyCommand, name: string): void {
  // an item after the name of the command could then be a subcommand or an
  // argument, and nothing tells which
  if (parent.arguments.length) {
    throw new Error(
      `Cannot add subcommand "${name}" to "${parent.name}" because it already has arguments defined.`
    )
  }
  // a command either runs an action or groups subcommands
  if (parent.action) {
    throw new Error(`Cannot add subcommand "${name}" to "${parent.name}" because it has an action.`)
  }
  if (findCommand(parent, name)) {
    const path = [...namesFromRoot(parent), name].join(' ')
    const siblings: ICommand[] = valuesOf(parent.commands)
    const taken = siblings.flatMap((sibling) => {
      return [sibling.name, ...sibling.aliases]
    })
    throw new Error(
      `Command name "${path}" is already used by a sibling command or its aliases: ${taken.join(', ')}`
    )
  }
}

import type { AnyCommand } from './AnyCommand'
import type { ICommand } from '../../types/ICommand'
import { findCommand } from '../../findCommand'
import { namesFromRoot } from './namesFromRoot'
import { valuesOf } from '@bemoje/iter/valuesOf'

/** Throws where the command cannot have a subcommand of the name. */
export function assertCanAddSubcommand(parent: AnyCommand, name: string): void {
  // A word after the name of the command would be a subcommand or an argument,
  // and nothing tells which
  if (parent.arguments.length) {
    throw new Error(
      `Cannot add subcommand "${name}" to "${parent.name}" because it already has arguments defined.`
    )
  }
  // A word after the name of the command would run its action or name a
  // subcommand, and it could not do both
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

import type { ICommand } from '../../types/ICommand'
import { findCommand } from '../../findCommand'
import { valuesOf } from '@bemoje/iter/valuesOf'

/** Throws for an alias of the subcommand of the name, one that is there or is to be added, that a sibling is called by. */
export function assertAliasesAreFree(parent: ICommand, name: string, aliases: readonly string[]): void {
  for (const alias of aliases) {
    const owner = findCommand(parent, alias)
    if (owner && owner.name !== name) {
      const siblings: ICommand[] = valuesOf(parent.commands)
      const aliasesOfAll = siblings
        .map((sibling) => {
          return `${sibling.name}: ${sibling.aliases.join(', ')}`
        })
        .join('\n')
      throw new Error(
        `Could not add alias for the command, '${name}'. Alias, "${alias}" is already used by a sibling command, '${owner.name}'.\n${aliasesOfAll}`
      )
    }
  }
}

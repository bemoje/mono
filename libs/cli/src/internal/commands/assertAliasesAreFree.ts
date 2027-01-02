import type { ICommand } from '../../types/ICommand'
import { findCommand } from '../../findCommand'
import { valuesOf } from '@bemoje/iter/valuesOf'

/**
 * Checks the aliases of a subcommand before they change. The `name` is that of the subcommand, and the `parent` is the
 * command above it.
 *
 * @throws When another subcommand of the `parent` has one of the `aliases` as its name or alias.
 */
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

import type { Command } from './Command'
import type { ICommand } from './types/ICommand'
import { valuesOf } from '@bemoje/object/valuesOf'

/**
 * Finds subcommand by name or alias
 */
export function findCommand<C extends Command = Command>(cmd: ICommand, nameOrAlias: string): C | undefined {
  // own only: a word as `constructor` names a property of every object
  const named = Object.hasOwn(cmd.commands, nameOrAlias) ? cmd.commands[nameOrAlias] : undefined
  return (named ??
    valuesOf(cmd.commands).find((c) => {
      return c.aliases.includes(nameOrAlias)
    })) as C | undefined
}

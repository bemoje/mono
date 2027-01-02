import type { Command } from './Command'
import type { ICommand } from './types/ICommand'
import { valuesOf } from '@bemoje/iter/valuesOf'
import { getOwnProperty } from '@bemoje/object/getOwnProperty'

/** Find a subcommand of a command by its name or by one of its aliases. Commands further down are not searched. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function findCommand<C extends Command<any, any, any, any> = Command>(
  cmd: ICommand,
  nameOrAlias: string
): C | undefined {
  // only an own property counts: `'constructor'` names a property of every
  // object
  return (getOwnProperty(cmd.commands, nameOrAlias) ??
    valuesOf(cmd.commands).find((c) => {
      return c.aliases.includes(nameOrAlias)
    })) as C | undefined
}

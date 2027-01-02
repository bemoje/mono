import type { ICommand } from '@bemoje/cli/ICommand'
import { findCommand } from '@bemoje/cli/findCommand'

/**
 * Finds a command by names that lead to it from the root, such as `['db', 'migrate']`. Each name is the name or an
 * alias of a subcommand of the command before it.
 *
 * The first name may also be the name of the root, unless a subcommand of the root has that name. It is undefined when
 * there is no such command.
 */
export function findCommandByNames(cli: ICommand, names: readonly string[]): ICommand | undefined {
  const isOfRoot = names[0] === cli.name && !findCommand(cli, cli.name)
  return names.slice(isOfRoot ? 1 : 0).reduce<ICommand | undefined>((parent, name) => {
    return parent && findCommand(parent, name)
  }, cli)
}

import type { ICommand } from '@bemoje/cli/ICommand'
import { findCommand } from '@bemoje/cli/findCommand'

/**
 * The command that the names lead to from the root, each a name or an alias of a subcommand of the one before. The
 * first may be the name of the root, which is then the one that is meant.
 */
export function findCommandByNames(cli: ICommand, names: readonly string[]): ICommand | undefined {
  const isOfRoot = names[0] === cli.name && !findCommand(cli, cli.name)
  return names.slice(isOfRoot ? 1 : 0).reduce<ICommand | undefined>((parent, name) => {
    return parent && findCommand(parent, name)
  }, cli)
}

import type { ICommand } from '@bemoje/cli/ICommand'
import { findCommand } from '@bemoje/cli/findCommand'

/** The command that the names lead to from `cmd`, each a name or an alias of a subcommand of the one before. */
export function findNamedBelow(cmd: ICommand, names: readonly string[]): ICommand | undefined {
  return names.reduce<ICommand | undefined>((above, name) => {
    return above && findCommand(above, name)
  }, cmd)
}

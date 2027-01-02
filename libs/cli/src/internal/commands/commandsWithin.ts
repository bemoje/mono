import type { ICommand } from '../../types/ICommand'
import { valuesOf } from '@bemoje/iter/valuesOf'

/** Lists a command and every command below it, depth first. */
export function commandsWithin<C extends ICommand>(cmd: C): C[] {
  // the commands below are of the same class, so they have the type of `cmd`
  const subcommands = valuesOf(cmd.commands) as C[]
  return [cmd, ...subcommands.flatMap(commandsWithin<C>)]
}

import type { ICommand } from '../../types/ICommand'
import { valuesOf } from '@bemoje/iter/valuesOf'

/** The command and every command below it, depth first. */
export function commandsWithin<C extends ICommand>(cmd: C): C[] {
  // typed as the command is: those below it are of the same class
  const subcommands = valuesOf(cmd.commands) as C[]
  return [cmd, ...subcommands.flatMap(commandsWithin<C>)]
}

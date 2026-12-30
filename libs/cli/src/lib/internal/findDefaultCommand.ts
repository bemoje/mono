import type { Command } from '../../Command'
import type { ICommand } from '../../types/ICommand'
import { findCommand } from '../../findCommand'

/** The subcommand that runs a command line which names none, if the command has one. */
export function findDefaultCommand(cmd: ICommand): Command | undefined {
  return cmd.defaultCommand === undefined ? undefined : findCommand(cmd, cmd.defaultCommand)
}

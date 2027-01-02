import type { Command } from '../../Command'
import type { ICommand } from '../../types/ICommand'
import { findCommand } from '../../findCommand'

/**
 * Finds the subcommand that runs when a command line names none. It is undefined when the command has no default
 * subcommand.
 */
export function findDefaultCommand(cmd: ICommand): Command | undefined {
  return cmd.defaultCommand === undefined ? undefined : findCommand(cmd, cmd.defaultCommand)
}

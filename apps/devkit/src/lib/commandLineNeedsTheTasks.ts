import type { ICommand } from '@bemoje/cli/ICommand'
import { findCommand } from '@bemoje/cli/findCommand'

/**
 * Whether a command line of devkit needs the tasks (`GATE_TASKS`), which take a while to load: `tasks`, which has a
 * subcommand for each, `run`, and the prompt of a command line without words. Another command, the help and the
 * version do not.
 *
 * @param cli - The command line of devkit, without the subcommands of `tasks`.
 * @param argv - The words after the program's name.
 */
export function commandLineNeedsTheTasks(cli: ICommand, argv: readonly string[]): boolean {
  // The options of the root, which may come before the command, take no value
  const word = argv.find((one) => !one.startsWith('-'))
  if (word === undefined) {
    return argv.length === 0
  }
  const name = findCommand(cli, word)?.name
  return name === 'tasks' || name === 'run'
}

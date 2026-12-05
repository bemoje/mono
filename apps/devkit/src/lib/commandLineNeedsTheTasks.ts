import type { ICommand } from '@bemoje/cli/ICommand'
import { findCommand } from '@bemoje/cli/findCommand'

/**
 * Whether a command line of devkit needs the tasks (`GATE_TASKS`), which take a while to load: a command of a task,
 * `run`, a word that names no command written by hand (it may name a task), the help that lists the commands, and the
 * prompt of a command line without words. A command written by hand and the version do not.
 *
 * @param cli - The command line of devkit, without the commands of the tasks.
 * @param argv - The words after the program's name.
 */
export function commandLineNeedsTheTasks(cli: ICommand, argv: readonly string[]): boolean {
  // The options of the root, which may come before the command, take no value
  const word = argv.find((one) => !one.startsWith('-'))
  if (word === undefined) {
    return !argv.some((one) => one === '--version' || one === '-V')
  }
  const cmd = findCommand(cli, word)
  return !cmd || cmd.name === 'run'
}

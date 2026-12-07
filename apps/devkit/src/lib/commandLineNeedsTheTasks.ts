import type { ICommand } from '@bemoje/cli/ICommand'
import { findCommand } from '@bemoje/cli/findCommand'

/**
 * Whether a command line of devkit needs the tasks (`GATE_TASKS`), which take a while to load: `tasks`, which has a
 * subcommand for each, `run`, and the prompt of `--interactive`, which offers every command. Another command, the
 * help and the version do not.
 *
 * @param cli - The command line of devkit, without the subcommands of `tasks`.
 * @param argv - The words after the program's name.
 */
export function commandLineNeedsTheTasks(cli: ICommand, argv: readonly string[]): boolean {
  // -i alone or among other short flags (-Di). A word of a tool that looks like it only loads the tasks needlessly
  if (argv.some((word) => word === '--interactive' || /^-[A-Za-z]*i/.test(word))) {
    return true
  }
  // The options of the root, which may come before the command, take no value
  const word = argv.find((one) => !one.startsWith('-'))
  const name = word === undefined ? undefined : findCommand(cli, word)?.name
  return name === 'tasks' || name === 'run'
}

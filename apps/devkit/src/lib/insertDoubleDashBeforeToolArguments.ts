import type { ICommand } from '@bemoje/cli/ICommand'
import type { Task } from '@bemoje/tasks/Task'
import { findCommand } from '@bemoje/cli/findCommand'
import { findUnknownOptionIndex } from '@bemoje/cli/findUnknownOptionIndex'

/**
 * Returns the command line with `--` put before the arguments for the tool of a task, so that they need no `--`: in
 * PowerShell, yarn.ps1 drops a bare one before devkit sees it. In a command line that names one task that takes tool
 * arguments (`takesToolArgs`), by its command (`dk eslint`) or in `dk run`, the first word that reads as an option and
 * is none of the command's (`findUnknownOptionIndex`) begins them: `dk eslint --force --max-warnings 0` is
 * `dk eslint --force -- --max-warnings 0`. Any other command line is given back as it is, and one with a `--` too.
 *
 * @param cli - The command line of devkit, with a command for each task (`addCommandOfEachTask`) and `run`.
 * @param argv - The words after the program's name.
 * @param tasks - The tasks of the commands.
 */
export function insertDoubleDashBeforeToolArguments(
  cli: ICommand,
  argv: readonly string[],
  tasks: readonly Task[]
): string[] {
  // The options of the root, which may come before the command, take no value
  const at = argv.findIndex((word) => !word.startsWith('-'))
  const cmd = at === -1 ? undefined : findCommand(cli, argv[at])
  const rest = argv.slice(at + 1)
  const unknown = cmd && !rest.includes('--') ? findUnknownOptionIndex(cmd, rest) : -1
  if (!cmd || unknown === -1) {
    return [...argv]
  }
  // `run` names its tasks among its words, before the tool's; a command of a task names its task
  const names = new Set(cmd.name === 'run' ? rest.slice(0, unknown) : [cmd.name])
  const named = tasks.filter((task) => names.has(task.name))
  return named.length === 1 && named[0].takesToolArgs
    ? [...argv.slice(0, at + 1 + unknown), '--', ...rest.slice(unknown)]
    : [...argv]
}

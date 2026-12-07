import type { ICommand } from '@bemoje/cli/ICommand'
import type { Task } from '@bemoje/tasks/Task'
import { findCommand } from '@bemoje/cli/findCommand'
import { findUnknownOptionIndex } from '@bemoje/cli/findUnknownOptionIndex'

/**
 * Returns the command line with `--` put before the arguments for the tool of a task, so that they need no `--`: in
 * PowerShell, yarn.ps1 drops a bare one before devkit sees it. In a command line that names one task that takes tool
 * arguments (`takesToolArgs`), by its command (`dk tasks eslint`) or in `dk run`, the first word that reads as an
 * option and is none of the command's (`findUnknownOptionIndex`) begins them: `dk tasks eslint --force --max-warnings 0`
 * is `dk tasks eslint --force -- --max-warnings 0`. Any other command line is given back as it is, and one with a `--`
 * too.
 *
 * @param cli - The command line of devkit, with `run` and `tasks`, which has a subcommand for each task
 * (`addCommandOfEachTask`).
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
  const first = at === -1 ? undefined : findCommand(cli, argv[at])
  // `tasks` has no options of its own: the word after it names the task
  const ofTask = first?.name === 'tasks' ? findCommand(first, argv[at + 1] ?? '') : undefined
  const cmd = first?.name === 'run' ? first : ofTask
  const restAt = at + (ofTask ? 2 : 1)
  const rest = argv.slice(restAt)
  const unknown = cmd && !rest.includes('--') ? findUnknownOptionIndex(cmd, rest) : -1
  if (!cmd || unknown === -1) {
    return [...argv]
  }
  // `run` names its tasks among its words, before the tool's; a command of a task names its task
  const names = new Set(ofTask ? [ofTask.name] : rest.slice(0, unknown))
  const named = tasks.filter((task) => names.has(task.name))
  return named.length === 1 && named[0].takesToolArgs
    ? [...argv.slice(0, restAt + unknown), '--', ...rest.slice(unknown)]
    : [...argv]
}

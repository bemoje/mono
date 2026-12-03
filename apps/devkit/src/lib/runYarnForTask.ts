import type { TaskContext } from '@bemoje/tasks/Task'
import { fitFilesByFolders } from './fitFilesByFolders'
import { getYarnCommand } from '@bemoje/monorepo/getYarnCommand'
import { runChild } from '@bemoje/monorepo/runChild'

/**
 * How many characters the arguments given to yarn may take. yarn runs a script in its own shell, and that starts the
 * tool of the script through a .cmd file that yarn makes for it, so on Windows the tool's command line goes through
 * cmd.exe, which takes at most 8,191 characters (a process started directly takes 32,767), however yarn itself is
 * started. That line also holds node, the path of the tool and the flags of the script: this leaves room for them.
 */
const MAX_ARGS_CHARS = 7000

/**
 * Runs yarn for a task, once (`yarn eslint-check:no-cache --quiet <files>`): in the root, each line it prints to the
 * task's log, and ended when the task's stop signal is aborted. Yarn is started as `getYarnCommand` says.
 *
 * With `files`, they are given after the arguments. A list that does not fit on one command line has folders in place
 * of files (`fitFilesByFolders`), and when not even those fit, it runs `argsForAll` with no list, as for every file.
 * An empty list runs nothing at all: a tool given no file works on everything.
 *
 * @param argsForAll - What runs every file, with no list. Default: `args` (ESLint and vitest work on everything when
 * they are given no file; the Prettier script that takes files waits for input instead).
 * @throws {Error} When yarn failed, or the task was stopped.
 */
export async function runYarnForTask(
  args: readonly string[],
  context: Pick<TaskContext, 'root' | 'log' | 'stopSignal'>,
  files?: readonly string[],
  argsForAll: readonly string[] = args
): Promise<void> {
  const { root, log, stopSignal } = context
  if (files?.length === 0) {
    return
  }
  const fitted = files && fitFilesByFolders(files, MAX_ARGS_CHARS - args.join(' ').length)
  const yarnArgs = fitted ? [...args, ...fitted] : [...argsForAll]
  const folders = fitted?.filter((path) => path.endsWith('/')).length ?? 0
  const list = files
    ? fitted
      ? ` <${files.length} file${files.length === 1 ? '' : 's'}${folders > 0 ? `, as ${fitted.length} paths of which ${folders} folders` : ''}>`
      : ` (${files.length} files do not fit on a command line, even as folders: all of them)`
    : ''
  log.log(`yarn ${(fitted ? args : argsForAll).join(' ')}${list}`)

  const yarn = getYarnCommand(yarnArgs)
  const { exitCode } = await runChild(yarn.command, yarn.args, { cwd: root, signal: stopSignal, onLine: log.line })
  if (stopSignal.aborted) {
    throw new Error(`yarn ${yarnArgs[0]} was stopped`)
  }
  if (exitCode !== 0) {
    throw new Error(`yarn ${(fitted ? args : argsForAll).join(' ')} failed with exit code ${exitCode}`)
  }
}

import type { RunResult } from '@bemoje/run/RunResult'
import type { TaskContext } from '@bemoje/tasks/TaskContext'
import { describeFailedRun } from './describeFailedRun'
import { fitFilesByFolders } from './fitFilesByFolders'
import { getPackageManager } from '@bemoje/monorepo/getPackageManager'
import { runInstall } from '@bemoje/monorepo/runInstall'
import { runPkgScript } from '@bemoje/run/runPkgScript'

/**
 * How many characters the arguments given to a script may take. The package manager runs a script in a shell, and on
 * Windows that is cmd.exe, which takes at most 8,191 characters on a command line (a process started directly takes
 * 32,767), however the package manager itself is started. That line also holds node, the path of the tool and the
 * flags of the script: this leaves room for them.
 */
const MAX_ARGS_CHARS = 7000

type Context = Pick<TaskContext, 'root' | 'log' | 'stopSignal'>

/**
 * Runs a script of the root package.json for a task, once, by the package manager of the repo (`runPkgScript`), e.g.
 * `eslint-check:no-cache --quiet <files>`: in the root, each line it prints to the task's log, and ended when the
 * task's stop signal is aborted.
 *
 * With `files`, they are given after the arguments. A list that does not fit on one command line has folders in place
 * of files (`fitFilesByFolders`), and when not even those fit, it runs `argsForAll` with no list, as for every file.
 * An empty list runs nothing at all: a tool given no file works on everything.
 *
 * @param args - The name of the script, and its arguments.
 * @param argsForAll - What runs every file, with no list. Default: `args` (ESLint and vitest work on everything when
 * they are given no file; the Prettier script that takes files waits for input instead).
 * @throws {Error} When the script failed, or the task was stopped.
 */
export async function runScriptForTask(
  args: readonly string[],
  context: Context,
  files?: readonly string[],
  argsForAll: readonly string[] = args
): Promise<void> {
  const { root, log, stopSignal } = context
  if (files?.length === 0) {
    return
  }
  const fitted = files && fitFilesByFolders(files, MAX_ARGS_CHARS - args.join(' ').length)
  const [name, ...rest] = fitted ? [...args, ...fitted] : [...argsForAll]
  const folders = fitted?.filter((path) => path.endsWith('/')).length ?? 0
  const list = files
    ? fitted
      ? ` <${files.length} file${files.length === 1 ? '' : 's'}${folders > 0 ? `, as ${fitted.length} paths of which ${folders} folders` : ''}>`
      : ` (${files.length} files do not fit on a command line, even as folders: all of them)`
    : ''
  const typed = `${getPackageManager(root).name} ${(fitted ? args : argsForAll).join(' ')}`
  log.log(`${typed}${list}`)

  const result = await runPkgScript(name, rest, {
    cwd: root,
    cancelSignal: stopSignal,
    reject: false,
    onLine: log.line,
  })
  throwOnFailure(result, typed)
}

/**
 * Installs what the package.json files of the repo ask for, for a task, by the package manager of the repo
 * (`runInstall`): in the root, each line it prints to the task's log, and ended when the task's stop signal is aborted.
 *
 * @param frozen - From the lock file as it is, failing when the package.json files ask for something else.
 * @throws {Error} When the install failed, or the task was stopped.
 */
export async function runInstallForTask(context: Context, { frozen = false } = {}): Promise<void> {
  const { root, log, stopSignal } = context
  const typed = getPackageManager(root).install({ frozen }).typed
  log.log(typed)

  const result = await runInstall({ frozen, cwd: root, cancelSignal: stopSignal, reject: false, onLine: log.line })
  throwOnFailure(result, typed)
}

/** Throws when a run failed, or was stopped: named as it is typed. Its lines are in the log already. */
function throwOnFailure(result: RunResult, typed: string): void {
  if (result.failed) {
    throw new Error(`${typed} ${describeFailedRun(result)}`)
  }
}

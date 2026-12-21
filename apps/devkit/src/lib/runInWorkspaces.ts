import type { RunContext } from '@bemoje/cli/RunContext'
import { exitCodeOfRun } from '@bemoje/monorepo/exitCodeOfRun'
import { failRun } from './failRun'
import { getPackageManager } from '@bemoje/monorepo/getPackageManager'
import { runProgramCallOnTerminal } from '@bemoje/monorepo/runProgramCallOnTerminal'
import { selectWorkspaces } from '@bemoje/monorepo/selectWorkspaces'
import { toError } from '@bemoje/object/toError'

/**
 * Runs a command of the package manager of the repo in every selected workspace, on the terminal of this process, each
 * after those it depends on where the package manager orders them (`yarn workspaces foreach`, `pnpm --recursive`). The
 * process exits with the exit code of the package manager; a selection that is not valid is printed, and exits with 1.
 *
 * @param run.selectors - Comma-separated directory names, paths, package names or globs (`selectWorkspaces`).
 * @param run.parallel - Up to 10 workspaces at a time. One at a time without.
 */
export async function runInWorkspaces(
  logger: RunContext['logger'],
  run: { selectors: string; command: string[]; parallel: boolean }
): Promise<void> {
  const { selectors, command, parallel } = run
  let names: string[]
  try {
    names = selectWorkspaces([selectors]).map((ws) => {
      return ws.name
    })
  } catch (error) {
    failRun(logger, toError(error).message)
    return
  }
  const call = getPackageManager().inWorkspaces(names, command, { parallel })
  process.exitCode = exitCodeOfRun(await runProgramCallOnTerminal(call))
}

import type { RunContext } from '@bemoje/cli/RunContext'
import { exitCodeOfRun } from '../repo/run/exitCodeOfRun'
import { failRun } from './failRun'
import { getColorEnv } from '@bemoje/node/getColorEnv'
import { getPackageManager } from '../repo/packages/getPackageManager'
import { runProgramCallOnTerminal } from '../repo/run/runProgramCallOnTerminal'
import { selectWorkspaces } from '../repo/workspaces/selectWorkspaces'
import { toError } from '@bemoje/fn/toError'

/**
 * Runs a command of the package manager of the repo in every selected workspace, on the terminal of this process, each
 * after those it depends on where the package manager orders them (`yarn workspaces foreach`, `pnpm --recursive`). The
 * process exits with the exit code of the package manager; a selection that is not valid is printed, and exits with 1.
 */
export async function runInWorkspaces(
  logger: RunContext['logger'],
  run: {
    /** Comma-separated directory names, paths, package names or globs. */
    selectors: string
    command: string[]
    /** Up to 10 workspaces at a time. One at a time without. */
    parallel: boolean
  }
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
  // The package manager pipes what each workspace prints, to put its name in
  // front
  process.exitCode = exitCodeOfRun(await runProgramCallOnTerminal(call, getColorEnv()))
}

import type { DevkitCommands } from '../lib/DevkitCommands'
import type { RunContextOf } from '@bemoje/cli/RunContextOf'
import { findWorkspace } from '../repo/workspaces/findWorkspace'
import { exitCodeOfRun } from '../repo/run/exitCodeOfRun'
import { getPackageManager } from '../repo/packages/getPackageManager'
import { runProgramCallOnTerminal } from '../repo/run/runProgramCallOnTerminal'

/**
 * `workspace <workspace> <command> [...args]`: runs a command of the package manager of the repo in one workspace,
 * named by its directory name, its path or its package name, on the terminal of this process. The process exits with the
 * exit code of the package manager.
 */
export async function workspaceAction({
  args: [name, command],
}: RunContextOf<DevkitCommands['workspace']>): Promise<void> {
  const call = getPackageManager().inWorkspace(toWorkspaceName(name), command)
  process.exitCode = exitCodeOfRun(await runProgramCallOnTerminal(call))
}

// Lets a workspace be named by its directory name or its path from the repo
// root: each of the two becomes the name of its package. Anything else (a
// package name, a glob) is returned as it is
function toWorkspaceName(name: string): string {
  return findWorkspace(name)?.name ?? name
}

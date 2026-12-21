import type { DevkitCommands } from '../lib/DevkitCommands'
import type { RunContextOf } from '@bemoje/cli/RunContextOf'
import { exitCodeOfRun } from '@bemoje/monorepo/exitCodeOfRun'
import { getPackageManager } from '@bemoje/monorepo/getPackageManager'
import { runProgramCallOnTerminal } from '@bemoje/monorepo/runProgramCallOnTerminal'
import { toWorkspaceName } from '@bemoje/monorepo/toWorkspaceName'

/**
 * `for workspace <workspace> <command> [...args]`: runs a command of the package manager of the repo
 * (`getPackageManager`) in one workspace, named by its directory name, its path or its package name, on the terminal of
 * this process. The process exits with the exit code of the package manager.
 */
export async function forWorkspaceAction({
  args: [name, command],
}: RunContextOf<DevkitCommands['for']['commands']['workspace']>): Promise<void> {
  const call = getPackageManager().inWorkspace(toWorkspaceName(name), command)
  process.exitCode = exitCodeOfRun(await runProgramCallOnTerminal(call))
}

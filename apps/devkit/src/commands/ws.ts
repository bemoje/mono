import type { DevkitCommands } from '../lib/DevkitCommands'
import type { RunContextOf } from '@bemoje/cli/RunContextOf'
import { RUN_FUNCTION_OF_PACKAGE_MANAGER } from '@bemoje/monorepo/RUN_FUNCTION_OF_PACKAGE_MANAGER'
import { exitCodeOfRun } from '@bemoje/monorepo/exitCodeOfRun'
import { getPackageManager } from '@bemoje/monorepo/getPackageManager'
import { selectWorkspaces } from '@bemoje/monorepo/selectWorkspaces'
import { toWorkspaceName } from '@bemoje/monorepo/toWorkspaceName'

/**
 * `ws <workspace> <command> [...args]`: runs a command of the package manager of the repo (`getPackageManager`) in one
 * workspace, named by its directory name, its path or its package name, on the terminal of this process. The process
 * exits with the exit code of the package manager.
 */
export async function wsAction({
  args: [name, command],
}: RunContextOf<DevkitCommands['for']['commands']['workspace']>) {
  const call = getPackageManager().inWorkspace(toWorkspaceName(name), command)
  process.exitCode = exitCodeOfRun(
    await RUN_FUNCTION_OF_PACKAGE_MANAGER[call.packageManager](call.args, {
      stdio: 'inherit',
      reject: false,
    })
  )
}

/**
 * `wsp|wss <workspace>[,<workspace>...] <command> [...args]`: runs a command of the package manager of the repo in every
 * selected workspace, each after those it depends on where the package manager orders them (`yarn workspaces
 * foreach`, `pnpm --recursive`). The selectors are comma-separated directory names, paths, package names or globs, e.g.
 * `string,array`, `@bemoje/devkit` or `'@bemoje/st*'` (`selectWorkspaces`). The process exits with the exit code of the
 * package manager.
 *
 * @param ctx - Its logger prints a selection that is not valid.
 * @param options.parallel - Up to 10 workspaces at a time. One at a time without.
 */
export async function wsForeachAction(
  {
    args: [selectors, command],
    logger,
  }: RunContextOf<DevkitCommands['for']['commands']['workspaces-parallel' | 'workspaces-sequential']>,
  { parallel }: { parallel: boolean }
) {
  let names: string[]
  try {
    names = selectWorkspaces([selectors]).map((ws) => {
      return ws.name
    })
  } catch (error) {
    logger.error((error as Error).message)
    process.exitCode = 1
    return
  }
  const call = getPackageManager().inWorkspaces(names, command, { parallel })
  process.exitCode = exitCodeOfRun(
    await RUN_FUNCTION_OF_PACKAGE_MANAGER[call.packageManager](call.args, {
      stdio: 'inherit',
      reject: false,
    })
  )
}

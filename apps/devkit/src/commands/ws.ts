import type { ConsoleLike } from '@bemoje/cli/ConsoleLike'
import { RUN_FUNCTION_OF_PACKAGE_MANAGER } from '@bemoje/monorepo/RUN_FUNCTION_OF_PACKAGE_MANAGER'
import { exitCodeOfRun } from '../lib/exitCodeOfRun'
import { getPackageManager } from '@bemoje/monorepo/getPackageManager'
import { getRepoRootDirpath } from '@bemoje/monorepo/getRepoRootDirpath'
import { getWorkspaces } from '@bemoje/monorepo/getWorkspaces'
import { selectWorkspaces } from '@bemoje/monorepo/selectWorkspaces'
import { toWorkspaceName } from '@bemoje/monorepo/toWorkspaceName'

/**
 * `ws <workspace> <command> [...args]`: runs a command of the package manager of the repo (`getPackageManager`) in one
 * workspace, named by its directory name, its path or its package name, on the terminal of this process. The process
 * exits with the exit code of the package manager.
 */
export async function wsAction(name: string, args: string[]) {
  const root = getRepoRootDirpath()
  const call = getPackageManager(root).inWorkspace(toWorkspaceName(name, getWorkspaces(root)), args)
  process.exitCode = exitCodeOfRun(
    await RUN_FUNCTION_OF_PACKAGE_MANAGER[call.packageManager](call.args, {
      cwd: root,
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
 * @param parallel - Up to 10 workspaces at a time. One at a time without.
 * @param logger - Where it prints a selection that is not valid.
 */
export async function wsForeachAction(selectors: string, args: string[], parallel: boolean, logger: ConsoleLike) {
  const root = getRepoRootDirpath()
  let names: string[]
  try {
    names = selectWorkspaces([selectors], getWorkspaces(root)).map((ws) => {
      return ws.name
    })
  } catch (error) {
    logger.error((error as Error).message)
    process.exitCode = 1
    return
  }
  const call = getPackageManager(root).inWorkspaces(names, args, { parallel })
  process.exitCode = exitCodeOfRun(
    await RUN_FUNCTION_OF_PACKAGE_MANAGER[call.packageManager](call.args, {
      cwd: root,
      stdio: 'inherit',
      reject: false,
    })
  )
}

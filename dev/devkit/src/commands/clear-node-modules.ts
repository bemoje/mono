import { confirmPrompt } from '@bemoje/terminal/confirmPrompt'
import { CheckFailedError } from '../lib/CheckFailedError'
import type { DevkitCommands } from '../lib/DevkitCommands'
import type { RunContextOf } from '@bemoje/cli/RunContextOf'
import { describeFailedRun } from '../repo/run/describeFailedRun'
import fs from 'fs'
import { getPackageManager } from '../repo/packages/getPackageManager'
import { getRepoRootDirpath } from '../repo/workspaces/getRepoRootDirpath'
import { listCleanInstallPaths } from '../lib/dependencies/listCleanInstallPaths'
import { resolveRemovable } from '../repo/files/resolveRemovable'
import { runProgramCallOnTerminal } from '../repo/run/runProgramCallOnTerminal'

/**
 * Removes what a clean install removes, then clears the cache of the package manager of the repo and installs
 * everything again. It lists what it will remove and asks first, unless told yes; on a dry run it only lists.
 *
 * @throws When one of them is a link or behind one: it removes nothing.
 * @throws When it has to ask and stdin is no terminal: it removes nothing.
 * @throws When the package manager fails to clear its cache or to install.
 */
export async function clearNodeModulesAction({
  opts,
  logger: log,
}: RunContextOf<DevkitCommands['clear-node-modules']>): Promise<void> {
  const packageManager = getPackageManager()
  const paths = await listCleanInstallPaths(packageManager)
  const root = getRepoRootDirpath()
  for (const path of paths) {
    resolveRemovable(root, path)
  }

  log.info('Deleting:')
  paths.forEach((p, i) => {
    return log.info('', i, p)
  })

  if (opts.dryRun) {
    return
  }

  if (!opts.yes) {
    if (!process.stdin.isTTY) {
      throw new CheckFailedError('There is no terminal to ask in: pass -y to delete the listed paths.')
    }
    if (!(await confirmPrompt('Are you sure you want to delete the listed paths?'))) {
      return
    }
  }

  for (const path of paths) {
    fs.rmSync(resolveRemovable(root, path), { recursive: true, force: true })
  }

  for (const [doing, call] of [
    [`Clearing the cache of ${packageManager.name}...`, packageManager.clearCache()],
    ['Installing...', packageManager.install()],
  ] as const) {
    log.info(doing)
    const result = await runProgramCallOnTerminal(call)
    if (result.failed) {
      throw new Error(`${call.typed} ${describeFailedRun(result)}`)
    }
  }
}

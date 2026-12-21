import { confirmPrompt } from '@bemoje/terminal/confirmPrompt'
import repo from '../../../../repo.config.ts'
import { CheckFailedError } from '../lib/CheckFailedError'
import type { DevkitCommands } from '../lib/DevkitCommands'
import type { RunContextOf } from '@bemoje/cli/RunContextOf'
import { RUN_FUNCTION_OF_PACKAGE_MANAGER } from '@bemoje/monorepo/RUN_FUNCTION_OF_PACKAGE_MANAGER'
import { describeFailedRun } from '@bemoje/monorepo/describeFailedRun'
import fs from 'fs'
import { getPackageManager } from '@bemoje/monorepo/getPackageManager'
import { getWorkspaces } from '@bemoje/monorepo/getWorkspaces'
import { glob } from 'glob'
import upath from 'upath'

/**
 * Removes the lock file, the node_modules folder of the repo and of every workspace, .dist (the finished builds and the
 * coverage report), the dist folder that a failed build left in a workspace, and the caches, then clears the cache of
 * the package manager of the repo (`getPackageManager`) and installs everything again. It lists what it will remove and
 * asks first, unless `yes`; with `dryRun` it only lists.
 *
 * @throws {CheckFailedError} When it has to ask and stdin is no terminal: it removes nothing.
 * @throws {Error} When the package manager fails to clear its cache or to install.
 */
export async function clearNodeModulesAction({
  opts,
  logger: log,
}: RunContextOf<DevkitCommands['clear-node-modules']>): Promise<void> {
  const packageManager = getPackageManager()
  const workspaces = getWorkspaces()
  const paths = (
    await glob([
      packageManager.lockfile,
      repo.paths.nodeModules,
      // A package manager puts a package here when a workspace asks for another version of it than the root has
      ...workspaces.map((workspace) => {
        return upath.join(workspace.path, repo.paths.nodeModules)
      }),
      repo.paths.dist,
      // Where a build is made and checked, and left when it failed
      ...workspaces.map((workspace) => {
        return workspace.buildDir
      }),
      repo.paths.cache,
    ])
  )
    .map((dp) => {
      return upath.normalize(dp)
    })
    .sort()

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

  for (const p of paths) {
    fs.rmSync(p, { recursive: true, force: true })
  }

  for (const [doing, call] of [
    [`Clearing the cache of ${packageManager.name}...`, packageManager.clearCache()],
    ['Installing...', packageManager.install()],
  ] as const) {
    log.info(doing)
    const result = await RUN_FUNCTION_OF_PACKAGE_MANAGER[call.packageManager](call.args, {
      stdio: 'inherit',
      reject: false,
    })
    if (result.failed) {
      throw new Error(`${call.typed} ${describeFailedRun(result)}`)
    }
  }
}

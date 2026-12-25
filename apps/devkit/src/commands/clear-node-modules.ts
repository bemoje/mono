import { confirmPrompt } from '@bemoje/terminal/confirmPrompt'
import { CheckFailedError } from '../lib/CheckFailedError'
import type { DevkitCommands } from '../lib/DevkitCommands'
import type { RunContextOf } from '@bemoje/cli/RunContextOf'
import { describeFailedRun } from '@bemoje/monorepo/describeFailedRun'
import fs from 'fs'
import { getPackageManager } from '@bemoje/monorepo/getPackageManager'
import { listCleanInstallPaths } from '../lib/dependencies/listCleanInstallPaths'
import { runProgramCallOnTerminal } from '@bemoje/monorepo/runProgramCallOnTerminal'

/**
 * Removes what a clean install removes (`listCleanInstallPaths`), then clears the cache of the package manager of the
 * repo (`getPackageManager`) and installs everything again. It lists what it will remove and asks first, unless `yes`;
 * with `dryRun` it only lists.
 *
 * @throws {CheckFailedError} When it has to ask and stdin is no terminal: it removes nothing.
 * @throws {Error} When the package manager fails to clear its cache or to install.
 */
export async function clearNodeModulesAction({
  opts,
  logger: log,
}: RunContextOf<DevkitCommands['clear-node-modules']>): Promise<void> {
  const packageManager = getPackageManager()
  const paths = await listCleanInstallPaths(packageManager)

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
    const result = await runProgramCallOnTerminal(call)
    if (result.failed) {
      throw new Error(`${call.typed} ${describeFailedRun(result)}`)
    }
  }
}

import type { Logger } from '@bemoje/node/Logger'
import { describeFailedRun } from '../lib/describeFailedRun'
import { exitCodeOfRun } from '../lib/exitCodeOfRun'
import fs from 'node:fs'
import { getRepoConfigFilepath } from '@bemoje/monorepo/getRepoConfigFilepath'
import { getRepoRootDirpath } from '@bemoje/monorepo/getRepoRootDirpath'
import { loadDevkitConfig } from '../core/config/config'
import { runRepoProgram } from '@bemoje/monorepo/runRepoProgram'
import upath from 'upath'

/**
 * `dk config`: opens the repo.config.ts of the repo, where devkit's settings are (its devkit part), in the editor: the
 * program `editor` as the repo declares it (`runRepoProgram`), given the file last, on the terminal of this process.
 * Each problem of the config is a warning first. A repo without one is told so, with exit code 1, and an editor that
 * fails sets its exit code.
 */
export async function configAction(
  _opts: unknown,
  { logger }: { logger: Pick<Logger, 'log' | 'warn' | 'error'> }
) {
  const root = getRepoRootDirpath()
  const filepath = getRepoConfigFilepath(root)
  if (!fs.existsSync(filepath)) {
    logger.error(
      `There is no repo.config.ts in ${root}: devkit's settings are its devkit part (defineRepoConfig of @bemoje/monorepo).`
    )
    process.exitCode = 1
    return
  }
  await loadDevkitConfig(root, logger.warn)
  const result = await runRepoProgram('editor', [filepath], { cwd: root, stdio: 'inherit', reject: false })
  if (result.failed) {
    logger.error(`The editor could not open ${filepath}: it ${describeFailedRun(result)}.`)
    process.exitCode = exitCodeOfRun(result)
    return
  }
  logger.log('Opened config file in IDE')
}

/** `dk config --filepath`: the path of the repo.config.ts of the repo. A hook that ends the run. */
export function configFilepathHook({ logger }: { logger: Pick<Logger, 'log'> }) {
  logger.log('config file:', getRepoConfigFilepath(getRepoRootDirpath()))
}

/** `dk config --dirpath`: the folder of the repo.config.ts of the repo, its root. A hook that ends the run. */
export function configDirpathHook({ logger }: { logger: Pick<Logger, 'log'> }) {
  logger.log('config dir:', upath.dirname(getRepoConfigFilepath(getRepoRootDirpath())))
}

import type { Logger } from '@bemoje/node/createLogger'
import { createCommandTemplates } from '../core/templates/lib/commands'
import { execSync } from 'node:child_process'
import fs from 'node:fs'
import { getRepoConfigFilepath } from '@bemoje/monorepo/getRepoConfigFilepath'
import { getRepoRootDirpath } from '@bemoje/monorepo/getRepoRootDirpath'
import { loadDevkitConfig } from '../core/config/config'
import upath from 'upath'

/**
 * `dk config`: opens the repo.config.ts of the repo, where devkit's settings are (its devkit part), with the
 * `openFileInIDE` command that it names, or the built-in one. A repo without one is told so, with exit code 1.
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
  const { templates } = await loadDevkitConfig(root, logger.warn)
  execSync(createCommandTemplates(templates?.commands).openFileInIDE.renderString({ filepath }))
  logger.log('Opened config file in IDE')
}

/** `dk config --filepath`: the path of the repo.config.ts of the repo. */
export function configFilepathHook({ logger }: { logger: Pick<Logger, 'log'> }) {
  logger.log('config file:', getRepoConfigFilepath(getRepoRootDirpath()))
  process.exitCode = 0
}

/** `dk config --dirpath`: the folder of the repo.config.ts of the repo, its root. */
export function configDirpathHook({ logger }: { logger: Pick<Logger, 'log'> }) {
  logger.log('config dir:', upath.dirname(getRepoConfigFilepath(getRepoRootDirpath())))
  process.exitCode = 0
}

import type { Logger } from '@mono/node'
import { configFile } from '../core/config/config'
import { execSync } from 'child_process'
import { templates } from '../core/templates/templates'
import upath from 'upath'

export function configAction(opts: object, { logger }: { logger: Logger }) {
  execSync(
    templates.commands.openFileInIDE.renderString({
      filepath: configFile.filepath, //
    })
  )
  logger.log('Opened config file in IDE')
}

export function configFilepathHook({ logger }: { logger: Logger }) {
  logger.log('config file:', configFile.filepath)
  process.exitCode = 0
}

export function configDirpathHook({ logger }: { logger: Logger }) {
  logger.log('config dir:', upath.dirname(configFile.filepath))
  process.exitCode = 0
}

import type { Logger } from '@bemoje/node/createLogger'
import { createCommandTemplates } from '../core/templates/lib/commands'
import { execSync } from 'child_process'
import { getConfigFile } from '../core/config/config'
import upath from 'upath'

export function configAction(
  opts: {
    dirpath?: boolean | undefined
    help?: boolean | undefined
    debug?: boolean | undefined
    version?: boolean | undefined
    filepath?: boolean | undefined
  },
  { logger }: { logger: Logger }
) {
  const configFile = getConfigFile()

  // Loading writes the file with every setting in it, so there is a file to open also the first time. The command
  // that opens it is the one the file itself has.
  const commands = createCommandTemplates(configFile.load().templates.commands)
  execSync(commands.openFileInIDE.renderString({ filepath: configFile.filepath }))
  logger.log('Opened config file in IDE')
}

export function configFilepathHook({ logger }: { logger: Logger }) {
  logger.log('config file:', getConfigFile().filepath)
  process.exitCode = 0
}

export function configDirpathHook({ logger }: { logger: Logger }) {
  logger.log('config dir:', upath.dirname(getConfigFile().filepath))
  process.exitCode = 0
}

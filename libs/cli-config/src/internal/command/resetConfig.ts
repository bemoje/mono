import type { ConfigFile } from '@bemoje/config/ConfigFile'
import type { ConsoleLike } from '@bemoje/cli/ConsoleLike'
import { confirmOrYes } from './confirmOrYes'

/** Resets the config to the defaults, after the user agrees. With `yes`, it does not ask. */
export async function resetConfig(
  configFile: ConfigFile<unknown>,
  historyDirpath: string,
  logger: ConsoleLike,
  { yes }: { yes: boolean | undefined }
): Promise<void> {
  const message = `Reset the config to the defaults?\nThe current one is kept as a copy in ${historyDirpath}`
  if (await confirmOrYes(message, { yes })) {
    configFile.reset()
    logger.log('The config is reset to the defaults.')
  }
}

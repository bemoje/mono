import type { ConfigFile } from '@bemoje/config/ConfigFile'
import type { ConfigHistory } from '@bemoje/config/ConfigHistory'
import type { ConsoleLike } from '@bemoje/cli/ConsoleLike'
import type { TSchema } from '@sinclair/typebox'
import { confirmOrYes } from './confirmOrYes'

/** Resets the config to the defaults, once the user agrees or with `yes`. */
export async function resetConfig(
  configFile: ConfigFile<TSchema>,
  history: ConfigHistory,
  logger: ConsoleLike,
  { yes }: { yes: boolean | undefined }
): Promise<void> {
  const message = `Reset the config to the defaults?\nThe current one is kept as a copy in ${history.dirpath}`
  if (await confirmOrYes(message, { yes })) {
    configFile.reset()
    logger.log('The config is reset to the defaults.')
  }
}

import type { ConfigFile } from '@bemoje/config/ConfigFile'
import type { ConfigHistory } from '@bemoje/config/ConfigHistory'
import type { ConsoleLike } from '@bemoje/cli/ConsoleLike'
import type { TSchema } from '@sinclair/typebox'
import { confirmOrYes } from './confirmOrYes'
import fs from 'fs-extra'
import upath from 'upath'

/** Replaces the config with a file, a path or the name of a copy in the history, once the user agrees or with `yes`. */
// eslint-disable-next-line @typescript-eslint/max-params
export async function restoreConfig(
  configFile: ConfigFile<TSchema>,
  history: ConfigHistory,
  file: string,
  yes: boolean | undefined,
  logger: ConsoleLike
): Promise<void> {
  const inHistory = upath.join(history.dirpath, file)
  const filepath = upath.resolve(!fs.existsSync(file) && fs.existsSync(inHistory) ? inHistory : file)
  if (!fs.existsSync(filepath)) {
    throw new Error(`There is no file ${filepath}`)
  }
  const message = `Replace the config with ${filepath}?\nThe current one is kept as a copy in ${history.dirpath}`
  if (await confirmOrYes(message, yes)) {
    configFile.restore(filepath)
    logger.log(`The config is replaced with ${filepath}`)
  }
}

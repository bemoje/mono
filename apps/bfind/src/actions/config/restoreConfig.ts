import { CONFIG_HISTORY_DIRPATH } from '../../constants'
import { configFile } from '../../config'
import { confirmOrYes } from './confirmOrYes'
import fs from 'fs-extra'
import upath from 'upath'

/** Replaces the config with a file: a path, or the name of a copy in the history. */
export async function restoreConfig(file: string, opts: { yes?: boolean }): Promise<void> {
  const inHistory = upath.join(CONFIG_HISTORY_DIRPATH, file)
  const filepath = upath.resolve(!fs.existsSync(file) && fs.existsSync(inHistory) ? inHistory : file)
  if (!fs.existsSync(filepath)) {
    throw new Error(`There is no file ${filepath}`)
  }
  const message = `Replace the config with ${filepath}?\nThe current one is kept as a copy in ${CONFIG_HISTORY_DIRPATH}`
  if (await confirmOrYes(message, opts.yes)) {
    configFile.restore(filepath)
    console.log(`The config is replaced with ${filepath}`)
  }
}

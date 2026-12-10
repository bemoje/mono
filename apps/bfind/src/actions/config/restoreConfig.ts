import type { ConfigFile } from '@bemoje/config/ConfigFile'
import type { TSchema } from '@sinclair/typebox'
import { confirmOrYes } from './confirmOrYes'
import fs from 'fs-extra'
import { historyOf } from './historyOf'
import upath from 'upath'

/** Replaces the config with a file: a path, or the name of a copy in the history. */
export async function restoreConfig(
  configFile: ConfigFile<TSchema>,
  file: string,
  opts: { yes?: boolean }
): Promise<void> {
  const kept = historyOf(configFile).dirpath
  const inHistory = upath.join(kept, file)
  const filepath = upath.resolve(!fs.existsSync(file) && fs.existsSync(inHistory) ? inHistory : file)
  if (!fs.existsSync(filepath)) {
    throw new Error(`There is no file ${filepath}`)
  }
  const message = `Replace the config with ${filepath}?\nThe current one is kept as a copy in ${kept}`
  if (await confirmOrYes(message, opts.yes)) {
    configFile.restore(filepath)
    console.log(`The config is replaced with ${filepath}`)
  }
}

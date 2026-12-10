import type { ConfigFile } from '@bemoje/config/ConfigFile'
import type { TSchema } from '@sinclair/typebox'
import { confirmOrYes } from './confirmOrYes'
import { historyOf } from './historyOf'

/** Resets the config to the defaults, once the user agrees or with `yes`. */
export async function resetConfig(configFile: ConfigFile<TSchema>, opts: { yes?: boolean }): Promise<void> {
  const kept = historyOf(configFile).dirpath
  const message = `Reset the config to the defaults?\nThe current one is kept as a copy in ${kept}`
  if (await confirmOrYes(message, opts.yes)) {
    configFile.reset()
    console.log('The config is reset to the defaults.')
  }
}

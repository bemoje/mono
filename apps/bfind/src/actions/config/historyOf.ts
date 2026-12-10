import type { ConfigFile } from '@bemoje/config/ConfigFile'
import type { ConfigHistory } from '@bemoje/config/ConfigHistory'
import type { TSchema } from '@sinclair/typebox'

/** The history of a config file, which the `config` command needs: an error for one that keeps none. */
export function historyOf(configFile: ConfigFile<TSchema>): ConfigHistory {
  if (!configFile.history) {
    throw new Error(`The config ${configFile.filepath} keeps no history.`)
  }
  return configFile.history
}

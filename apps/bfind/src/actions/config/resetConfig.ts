import { CONFIG_HISTORY_DIRPATH } from '../../constants'
import { configFile } from '../../config'
import { confirmOrYes } from './confirmOrYes'

export async function resetConfig(opts: { yes?: boolean }): Promise<void> {
  const message = `Reset the config to the defaults?\nThe current one is kept as a copy in ${CONFIG_HISTORY_DIRPATH}`
  if (await confirmOrYes(message, opts.yes)) {
    configFile.reset()
    console.log('The config is reset to the defaults.')
  }
}

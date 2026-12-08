import type { Config } from '../../../config'
import { INDEX_CONFIG_FILEPATH } from '../../../constants'
import colors from 'ansi-colors'
import fs from 'fs-extra'
import { indexedConfig } from '../../../config'
import { isEqual } from 'es-toolkit'

export function printIndexConfigChanged(config: Config): void {
  const indexed: unknown = fs.existsSync(INDEX_CONFIG_FILEPATH)
    ? fs.readJsonSync(INDEX_CONFIG_FILEPATH)
    : undefined
  if (!isEqual(indexed, indexedConfig(config))) {
    console.log(
      colors.yellow('The config of what is indexed changed since the index was built. Run `bfind index`.')
    )
  }
}

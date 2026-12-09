import type { Config } from '../config'
import { INDEX_CONFIG_FILENAME } from '../constants'
import fs from 'fs-extra'
import { indexedConfig } from '../config'
import { isEqual } from 'es-toolkit/predicate/isEqual'
import upath from 'upath'

/**
 * Whether the index in `dirpath` is to be built anew: it is older than `reindexAfterMinutes` of the config, or the
 * config of what is indexed changed since it was built.
 */
export function isIndexOutdated(config: Config, dirpath: string): boolean {
  const fpath = upath.join(dirpath, INDEX_CONFIG_FILENAME)
  const ageMinutes = (Date.now() - fs.statSync(fpath).mtimeMs) / 60_000
  return ageMinutes >= config.reindexAfterMinutes || !isEqual(fs.readJsonSync(fpath), indexedConfig(config))
}

import type { Config } from '../config'
import { INDEX_CONFIG_FILENAME } from '../constants'
import fs from 'fs-extra'
import { indexedConfig } from '../config'
import { isEqual } from 'es-toolkit/predicate/isEqual'
import upath from 'upath'

const MS_PER_MINUTE = 60_000

/**
 * Whether the index in `dirpath` is to be built anew: it is older than `reindexAfterMinutes` of the config, or the
 * config of what is indexed changed since it was built.
 */
export function isIndexOutdated(config: Config, dirpath: string): boolean {
  const configFilepath = upath.join(dirpath, INDEX_CONFIG_FILENAME)
  // Not below zero: the time of a file is finer than that of the clock, so one just written can be ahead of it
  const ageMinutes = Math.max(0, Date.now() - fs.statSync(configFilepath).mtimeMs) / MS_PER_MINUTE
  const isOld = ageMinutes >= config.reindexAfterMinutes
  return isOld || !isEqual(fs.readJsonSync(configFilepath), indexedConfig(config))
}

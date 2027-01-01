import type { Config } from '../config'
import { INDEX_CONFIG_FILENAME } from '../constants'
import type { IndexSettings } from './IndexSettings'
import fs from 'fs-extra'
import { isEqual } from 'es-toolkit/predicate/isEqual'
import { readIndexRecipe } from './readIndexRecipe'
import upath from 'upath'

const MS_PER_MINUTE = 60_000

/**
 * Whether the index in `dirpath` is to be built anew: it is older than the config allows, or a default of what is
 * indexed is no longer what it was when it was built.
 */
export function isIndexOutdated(
  config: Pick<Config, 'reindexAfterMinutes'>,
  defaults: IndexSettings,
  dirpath: string
): boolean {
  // Not below zero: the time of a file is finer than that of the clock, so one
  // just written can be ahead of it
  const builtAt = fs.statSync(upath.join(dirpath, INDEX_CONFIG_FILENAME)).mtimeMs
  const ageMinutes = Math.max(0, Date.now() - builtAt) / MS_PER_MINUTE
  const isOld = ageMinutes >= config.reindexAfterMinutes
  return isOld || !isEqual(readIndexRecipe(dirpath).defaults, defaults)
}

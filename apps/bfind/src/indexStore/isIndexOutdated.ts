import { INDEX_CONFIG_FILENAME } from '../constants'
import { INDEX_VERSION } from './INDEX_VERSION'
import type { IndexSettings } from './IndexSettings'
import fs from 'node:fs'
import { isEqual } from 'es-toolkit/predicate/isEqual'
import { readIndexRecipe } from './readIndexRecipe'
import upath from 'upath'

const MS_PER_MINUTE = 60_000

/**
 * Whether the index in `dirpath` is to be built anew: it is older than the minutes allowed, an earlier version of
 * bfind built it, or a default of what is indexed is no longer what it was when it was built.
 */
export function isIndexOutdated(reindexAfterMinutes: number, defaults: IndexSettings, dirpath: string): boolean {
  // Not below zero: the time of a file is finer than that of the clock, so one
  // just written can be ahead of it
  const builtAt = fs.statSync(upath.join(dirpath, INDEX_CONFIG_FILENAME)).mtimeMs
  const ageMinutes = Math.max(0, Date.now() - builtAt) / MS_PER_MINUTE
  const isOld = ageMinutes >= reindexAfterMinutes
  if (isOld) {
    return true
  }
  const { version = 1, defaults: defaultsOfBuild } = readIndexRecipe(dirpath)
  return version < INDEX_VERSION || !isEqual(defaultsOfBuild, defaults)
}

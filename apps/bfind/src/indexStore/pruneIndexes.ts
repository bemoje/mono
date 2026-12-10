import { INDEXES_KEPT } from '../constants'
import { INDEX_BUILD_ABANDONED_AFTER_MS } from '../constants'
import { INDEX_DATA_DIRPATH } from '../constants'
import { INDEX_DIRNAME } from '../constants'
import { findIndexes } from './findIndexes'
import fs from 'fs-extra'
import upath from 'upath'

/**
 * Deletes the indexes that are no longer needed. The newest stay (`INDEXES_KEPT`), and so does one that another process
 * is building.
 */
export async function pruneIndexes(): Promise<void> {
  const complete = findIndexes()
  const keep = new Set(complete.slice(0, INDEXES_KEPT))
  for (const name of await fs.readdir(INDEX_DATA_DIRPATH)) {
    const fspath = upath.join(INDEX_DATA_DIRPATH, name)
    const isBeingBuilt =
      INDEX_DIRNAME.test(name) &&
      !complete.includes(fspath) &&
      Date.now() - Number(name) < INDEX_BUILD_ABANDONED_AFTER_MS
    if (keep.has(fspath) || isBeingBuilt) {
      continue
    }
    // One that cannot be deleted now (a file of it is being read) is deleted after the next build
    await fs.remove(fspath).catch(() => {})
  }
}

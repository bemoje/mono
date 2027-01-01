import { APPDATA_DIRPATH } from '../constants'
import { INDEX_LOCK_FILEPATH } from '../constants'
import { ensureDirectory } from '../util/ensureDirectory'
import fs from 'node:fs'
import { isIndexBeingBuilt } from './isIndexBeingBuilt'
import { toError } from '@bemoje/fn/toError'

/**
 * Takes the lock of building the index, so that one process builds it at a time. Returns the function that gives it
 * back, or nothing when another process has it.
 */
export function acquireIndexLock(): (() => void) | undefined {
  if (isIndexBeingBuilt()) {
    return
  }
  ensureDirectory(APPDATA_DIRPATH)
  // Left by a build that ended without giving it back
  fs.rmSync(INDEX_LOCK_FILEPATH, { force: true })
  try {
    fs.writeFileSync(INDEX_LOCK_FILEPATH, String(process.pid), { flag: 'wx' })
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'EEXIST') {
      return
    }
    throw toError(error)
  }
  return () => {
    return fs.rmSync(INDEX_LOCK_FILEPATH, { force: true })
  }
}

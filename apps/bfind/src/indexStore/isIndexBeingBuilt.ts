import { isDeadPathError } from '@bemoje/fs/isDeadPathError'
import { isUnreadableError } from '@bemoje/fs/isUnreadableError'
import { toError } from '@bemoje/fn/toError'
import { INDEX_BUILD_ABANDONED_AFTER_MS } from '../constants'
import { INDEX_LOCK_FILEPATH } from '../constants'
import fs from 'fs-extra'

/** Whether a process is building the index: the lock is there, and the process that wrote it still runs. */
export function isIndexBeingBuilt(): boolean {
  let pid: number
  try {
    if (Date.now() - fs.statSync(INDEX_LOCK_FILEPATH).mtimeMs > INDEX_BUILD_ABANDONED_AFTER_MS) {
      return false
    }
    pid = Number(fs.readFileSync(INDEX_LOCK_FILEPATH, 'utf8'))
  } catch (error) {
    const failure = toError(error)
    // No lock, or one that is being written or removed
    if (!isDeadPathError(failure) && !isUnreadableError(failure)) {
      throw failure
    }
    return false
  }
  if (!pid) {
    // Created, and not written yet
    return true
  }
  try {
    process.kill(pid, 0)
    return true
  } catch (error) {
    // Not permitted to signal it: it runs
    return (error as NodeJS.ErrnoException).code === 'EPERM'
  }
}

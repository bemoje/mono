import fs from 'node:fs'
import { isDeadPathError } from './isDeadPathError'
import { isUnreadableError } from './isUnreadableError'
import path from 'node:path'
import { toError } from '@bemoje/fn/toError'

/**
 * Whether a directory is one of those that it is in, as where a volume is mounted inside itself: a walk would go on
 * into it without end. Only those above it of its own name are compared, as such a loop repeats the name. A link to a
 * directory above counts as that directory.
 */
export function isWithinItself(dirpath: string): boolean {
  const name = path.basename(dirpath)
  for (let above = path.dirname(dirpath); above !== path.dirname(above); above = path.dirname(above)) {
    if (path.basename(above) === name && isSameDirectory(above, dirpath)) {
      return true
    }
  }
  return false
}

function isSameDirectory(dirpath: string, other: string): boolean {
  const identity = identityOf(dirpath)
  return identity !== undefined && identity === identityOf(other)
}

// As `bigint`: an inode of NTFS is too large for a number, which rounds those
// of different directories to one. None where there is no inode to tell by
function identityOf(dirpath: string): string | undefined {
  try {
    const { dev, ino } = fs.statSync(dirpath, { bigint: true })
    return ino ? `${dev}-${ino}` : undefined
  } catch (error) {
    const failure = toError(error)
    if (!isDeadPathError(failure) && !isUnreadableError(failure)) {
      throw failure
    }
    return undefined
  }
}

import type { Stats } from 'node:fs'
import fs from 'node:fs'
import { ifReadable } from './internal/ifReadable'
import path from 'node:path'

/**
 * Makes what tells a walk of `root` whether a directory is one of those that the walk went through to it, as where a
 * volume is mounted inside itself: the walk would go on into it without end. To be asked of each directory as the
 * walk comes to it, the root first, with the stats the walk has of it. One that cannot be told is no loop.
 */
export function createLoopDetector(root: string): (dirpath: string, stats: Pick<Stats, 'ino'>) => boolean {
  const inodes = new Set<number>()
  return (dirpath, { ino }) => {
    if (!inodes.has(ino)) {
      inodes.add(ino)
      return false
    }
    // may be that of another directory: on Windows an inode is too large for a
    // number, which is rounded
    return isOneAbove(path.resolve(dirpath), path.resolve(root))
  }
}

function isOneAbove(dirpath: string, root: string): boolean {
  const identity = identityOf(dirpath)
  let above = dirpath
  while (identity && above !== root && above !== path.dirname(above)) {
    above = path.dirname(above)
    if (identityOf(above) === identity) {
      return true
    }
  }
  return false
}

// None where the file system has no inode to tell by: it says 0, or -1 when
// its own does not fit. Of a share that gives an inode to directories of
// two volumes, the time they were made tells them apart
function identityOf(dirpath: string): string | undefined {
  const stats = ifReadable(() => {
    return fs.statSync(dirpath, { bigint: true })
  })
  return stats && stats.ino !== 0n && stats.ino !== -1n
    ? `${stats.dev}-${stats.ino}-${stats.birthtimeNs}`
    : undefined
}

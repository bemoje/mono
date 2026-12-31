import { WORK_APP_PATHS } from '@bemoje/devkit/src/repo/config/WORK_APP_PATHS'
import fs from 'node:fs'
import { isFileSystemError } from '../fileSystemError'
import path from 'node:path'
import { toError } from '@bemoje/fn/toError'

// The systems that watch a whole directory themselves. Elsewhere Node walks it
// and watches file by file, which an installed worktree is too large for
const IS_TREE_WATCHABLE = process.platform === 'win32' || process.platform === 'darwin'
const GIT_DIRECTORY = '.git'
// What git ignores, and a gate writes all the time it runs
const MADE_DIRECTORIES: ReadonlySet<string> = new Set(WORK_APP_PATHS.made)

/** Counts what changes under directories, from when each is first asked about. */
export type TreeWatcher = {
  /** Another text once anything under the directory has changed; none when that cannot be told. */
  readonly stampOf: (directory: string) => Promise<string | undefined>
  readonly close: () => void
}

type Watched = {
  readonly watcher: fs.FSWatcher
  // Which directory this is: one removed and made again is another
  readonly identity: string
  readonly watch: number
  changes: number
}

/** `onChange` is called at each change under a watched directory, also one that comes after it was asked about. */
export function treeWatcher(onChange: () => void): TreeWatcher {
  const watched = new Map<string, Watched>()
  let watches = 0
  const drop = (directory: string) => {
    watched.get(directory)?.watcher.close()
    watched.delete(directory)
  }
  const start = (directory: string, identity: string): Watched | undefined => {
    let entry: Watched | undefined
    const hear = (name: string | null) => {
      if (!entry) {
        return
      }
      if (isOfDirectoryItself(name) && identityOf(directory) !== identity) {
        // Windows tells of a removed directory without end, until it is let go
        drop(directory)
        onChange()
      } else if (name === null || isReadByAnswers(name)) {
        entry.changes += 1
        onChange()
      }
    }
    try {
      const watcher = fs.watch(directory, { recursive: true }, (_event, name) => {
        hear(name)
      })
      watches += 1
      entry = { watcher, identity, watch: watches, changes: 0 }
      watcher.on('error', () => {
        drop(directory)
        onChange()
      })
      watcher.unref()
      watched.set(directory, entry)
    } catch (error) {
      // Not watched, so nothing of it is kept
      if (!isFileSystemError(error)) {
        throw toError(error)
      }
    }
    return entry
  }
  return {
    stampOf: async (directory) => {
      if (!IS_TREE_WATCHABLE) {
        return
      }
      // The notices that have come in are counted first
      await new Promise(setImmediate)
      const identity = identityOf(directory)
      const known = watched.get(directory)
      if (known && known.identity !== identity) {
        drop(directory)
      }
      const entry = identity ? (watched.get(directory) ?? start(directory, identity)) : undefined
      return entry && `${entry.watch}:${entry.changes}`
    },
    close: () => {
      for (const directory of watched.keys()) {
        drop(directory)
      }
    },
  }
}

// No answer is made of git's own files, nor of what is made
function isReadByAnswers(name: string): boolean {
  const parts = name.split(/[\\/]/)
  const isMade = parts.some((part) => {
    return MADE_DIRECTORIES.has(part)
  })
  return parts[0] !== GIT_DIRECTORY && !isMade
}

// A notice of what is in the directory names it from there; one with no name
// says that notices were lost
function isOfDirectoryItself(name: string | null): boolean {
  return name === null || path.isAbsolute(name)
}

// None for one that is gone, or going: the system then refuses to look at it
function identityOf(directory: string): string | undefined {
  try {
    const stats = fs.statSync(directory, { throwIfNoEntry: false, bigint: true })
    return stats && `${stats.ino}:${stats.birthtimeNs}`
  } catch (error) {
    if (isFileSystemError(error)) {
      return undefined
    }
    throw toError(error)
  }
}

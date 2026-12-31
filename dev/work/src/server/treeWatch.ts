import fs from 'node:fs'

// The systems that watch a whole directory themselves. Elsewhere Node walks it
// and watches file by file, which an installed worktree is too large for
const IS_TREE_WATCHABLE = process.platform === 'win32' || process.platform === 'darwin'
// What no answer is made of: what is installed, and git's own
const UNWATCHED_PATTERN = /^\.git([\\/]|$)|(^|[\\/])node_modules([\\/]|$)/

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
    try {
      const watcher = fs.watch(directory, { recursive: true }, (_event, name) => {
        // No name says that notices were lost
        if (entry && (typeof name !== 'string' || !UNWATCHED_PATTERN.test(name))) {
          entry.changes += 1
          onChange()
        }
      })
      watches += 1
      entry = { watcher, identity, watch: watches, changes: 0 }
      watcher.on('error', () => {
        drop(directory)
        onChange()
      })
      watcher.unref()
      watched.set(directory, entry)
    } catch {
      // Not watched, so nothing of it is kept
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
      const stats = fs.statSync(directory, { throwIfNoEntry: false, bigint: true })
      const identity = stats && `${stats.ino}:${stats.birthtimeNs}`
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

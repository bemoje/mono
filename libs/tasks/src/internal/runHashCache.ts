import type { HashCache } from '../types/HashCache'

/** The hash cache of a run, which the run clears after every task whose run ran. */
export type RunHashCache = HashCache & { readonly clear: () => void }

/**
 * The hash cache of a run. It never keeps the hash of a file that a task of the run may write: such a file is hashed
 * every time, as a rewrite can keep its size and time stamp (one clock tick on Windows). The run clears it after every
 * task whose run ran, since that run may have written a file without saying so.
 *
 * @param mayBeWritten - Whether a task of the run may write the file, by absolute path.
 */
export default function runHashCache(
  hashes: Map<string, Promise<string | undefined>>,
  mayBeWritten: (absolute: string) => boolean
): RunHashCache {
  const writable = new Map<string, boolean>()
  const isWritable = (absolute: string) => {
    if (!writable.has(absolute)) {
      writable.set(absolute, mayBeWritten(absolute))
    }
    return writable.get(absolute)!
  }
  return {
    get: (absolute) => {
      return isWritable(absolute) ? undefined : hashes.get(absolute)
    },
    set: (absolute, hash) => {
      return isWritable(absolute) ? undefined : hashes.set(absolute, hash)
    },
    clear: () => {
      return hashes.clear()
    },
  }
}

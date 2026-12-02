import type { HashCache } from '../files/hashTaskFiles'

/**
 * The hash cache of a run: it keeps the hash of a file for the whole run, but never for a file that a task of the run
 * may write. Such a file is hashed every time: a rewrite can keep its size and time stamp (one clock tick on Windows).
 *
 * @param mayBeWritten - Whether a task of the run may write the file, by absolute path.
 */
export default function runHashCache(
  hashes: Map<string, Promise<string | undefined>>,
  mayBeWritten: (absolute: string) => boolean
): HashCache {
  const writable = new Map<string, boolean>()
  const isWritable = (absolute: string) => {
    if (!writable.has(absolute)) {
      writable.set(absolute, mayBeWritten(absolute))
    }
    return writable.get(absolute)!
  }
  return {
    get: (absolute) => (isWritable(absolute) ? undefined : hashes.get(absolute)),
    set: (absolute, hash) => (isWritable(absolute) ? undefined : hashes.set(absolute, hash)),
  }
}

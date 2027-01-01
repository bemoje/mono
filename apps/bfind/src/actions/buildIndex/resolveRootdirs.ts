import type { IndexBuild } from './IndexBuild'
import { isDeadPathError } from '@bemoje/fs/isDeadPathError'
import { isUnreadableError } from '@bemoje/fs/isUnreadableError'
import { resolveDirpathGlobs } from '@bemoje/fs/resolveDirpathGlobs'

/**
 * The directories to walk: what the root directories name and match. Logs why one that cannot be read is left out,
 * when asked to.
 */
export function resolveRootdirs({ settings, log }: IndexBuild): string[] {
  return resolveDirpathGlobs(settings.rootdirs, (_dirpath, error) => {
    if (!isUnreadableError(error) && !isDeadPathError(error)) {
      throw error
    }
    if (isUnreadableError(error) && settings.printScanErrors) {
      log(`Left out of rootdirs: ${error.message}`)
    }
  })
}

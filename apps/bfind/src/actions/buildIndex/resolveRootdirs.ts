import type { IndexBuild } from './IndexBuild'
import { isDeadPathError } from '@bemoje/fs/isDeadPathError'
import { isUnreadableError } from '@bemoje/fs/isUnreadableError'
import { resolveDirpathGlobs } from '@bemoje/fs/resolveDirpathGlobs'

/**
 * The directories to walk: what the root directories of the config name and match. Logs why one that cannot be read
 * is left out, when the config says so.
 */
export function resolveRootdirs({ config, log }: IndexBuild): string[] {
  return resolveDirpathGlobs(config.rootdirs, (_dirpath, error) => {
    if (!isUnreadableError(error) && !isDeadPathError(error)) {
      throw error
    }
    if (isUnreadableError(error) && config.printScanErrors) {
      log(`Left out of rootdirs: ${error.message}`)
    }
  })
}

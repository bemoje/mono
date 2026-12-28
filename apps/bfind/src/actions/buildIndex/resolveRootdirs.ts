import type { IndexBuild } from './IndexBuild'
import { isNotThereError } from '../../util/isNotThereError'
import { isUnreadableError } from '../../util/isUnreadableError'
import { resolveDirpathGlobs } from '@bemoje/fs/resolveDirpathGlobs'

/**
 * The directories to walk: what `rootdirs` of the config names and matches. Logs why one that cannot be read is left
 * out, when the config says so.
 */
export function resolveRootdirs({ config, log }: IndexBuild): string[] {
  return resolveDirpathGlobs(config.rootdirs, (_dirpath, error) => {
    if (!isUnreadableError(error) && !isNotThereError(error)) {
      throw error
    }
    if (isUnreadableError(error) && config.printScanErrors) {
      log(`Left out of rootdirs: ${error.message}`)
    }
  })
}

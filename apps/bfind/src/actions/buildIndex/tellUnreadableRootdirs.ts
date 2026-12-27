import type { IndexBuild } from './IndexBuild'
import fs from 'fs-extra'
import { isNotThereError } from '../../util/isNotThereError'
import { isUnreadableError } from '../../util/isUnreadableError'
import { toError } from '@bemoje/object/toError'

/**
 * Logs why an entry of `rootdirs` of the config that cannot be read is left out, when the config says so:
 * `resolveDirpathGlobs` leaves it out without a word. Only an entry that is a path is told of, not what a wildcard
 * matches.
 */
export function tellUnreadableRootdirs({ config, log }: IndexBuild): void {
  if (!config.printScanErrors) {
    return
  }
  for (const rootdir of config.rootdirs) {
    try {
      fs.statSync(fs.realpathSync.native(rootdir))
    } catch (error) {
      const failure = toError(error)
      if (isUnreadableError(failure)) {
        log(`Left out of rootdirs: ${failure.message}`)
      } else if (!isNotThereError(failure)) {
        throw failure
      }
    }
  }
}

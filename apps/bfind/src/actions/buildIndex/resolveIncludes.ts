import type { IndexBuild } from './IndexBuild'
import { alternativesOfGlob } from '../../util/alternativesOfGlob'
import { asDirpathGlob } from '../../util/asDirpathGlob'
import { isDeadPathError } from '@bemoje/fs/isDeadPathError'
import { isUnreadableError } from '@bemoje/fs/isUnreadableError'
import { resolveDirpathGlobs } from '@bemoje/fs/resolveDirpathGlobs'
import { uniq } from 'es-toolkit/array/uniq'

/**
 * The directories to walk, each by itself: those that the includes name and match, each once, without those that are
 * ignored. Logs why one that cannot be read is left out, once, when asked to.
 */
export function resolveIncludes(build: IndexBuild): string[] {
  const onUnresolvable = tellingOnce(build)
  // each glob by itself, or what one names inside another would be lost
  const dirpaths = build.settings.include.flatMap(alternativesOfGlob).flatMap((glob) => {
    return resolveDirpathGlobs([asDirpathGlob(glob)], onUnresolvable)
  })
  return uniq(dirpaths).sort().filter(build.filter.dir)
}

function tellingOnce({ settings, log }: IndexBuild): (dirpath: string, error: Error) => void {
  const told = new Set<string>()
  return (_dirpath, error) => {
    if (!isUnreadableError(error) && !isDeadPathError(error)) {
      throw error
    }
    if (isUnreadableError(error) && settings.printScanErrors && !told.has(error.message)) {
      told.add(error.message)
      log(`Left out of the includes: ${error.message}`)
    }
  }
}

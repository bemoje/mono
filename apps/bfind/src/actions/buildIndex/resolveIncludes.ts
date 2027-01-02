import type { IndexBuild } from './IndexBuild'
import { alternativesOfGlob } from '../../util/alternativesOfGlob'
import { asDirpathGlob } from '../../util/asDirpathGlob'
import { isDeadPathError } from '@bemoje/fs/isDeadPathError'
import { isUnreadableError } from '@bemoje/fs/isUnreadableError'
import { resolveDirpathGlobs } from '@bemoje/fs/resolveDirpathGlobs'
import { uniq } from 'es-toolkit/array/uniq'

/**
 * Finds the directories that the includes of a build name or match. Each of them is walked on its own, so each is in
 * the list once. A directory that is ignored is left out.
 *
 * A directory that cannot be read is left out too. Why it is left out is logged once, when the build prints scan errors.
 */
export function resolveIncludes(build: IndexBuild): string[] {
  const onUnresolvable = tellingOnce(build)
  // each glob is resolved on its own, because a directory inside another would
  // be lost when they are resolved together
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

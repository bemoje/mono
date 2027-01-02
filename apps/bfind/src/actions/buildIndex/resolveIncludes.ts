import type { IndexBuild } from './IndexBuild'
import { PathFilter } from './PathFilter'
import { alternativesOfGlob } from '../../util/alternativesOfGlob'
import { belowDirectory } from '../../util/belowDirectory'
import { isDeadPathError } from '@bemoje/fs/isDeadPathError'
import { isUnreadableError } from '@bemoje/fs/isUnreadableError'
import { resolveDirpathGlobs } from '@bemoje/fs/resolveDirpathGlobs'
import { uniq } from 'es-toolkit/array/uniq'

/**
 * The directories to walk: what the includes name and match, each once. One inside another is left to the walk of that
 * one, unless an ignored directory is between them, which no walk goes through: so an include is walked where the home
 * directory around it is ignored.
 */
export function resolveIncludes(build: IndexBuild): string[] {
  const dirpaths = namedDirpathsOf(build)
  // what is asked here is not told of: the walk tells of what it ignores
  const { dir: isWalked } = new PathFilter({ ...build.settings, printScanIgnored: false }, build.log)
  return dirpaths.filter((dirpath) => {
    return !dirpaths.some((root) => {
      return root !== dirpath && isReached(dirpath, { from: root, isWalked })
    })
  })
}

// Each include by itself, or those inside another would be lost. Logs why a
// directory that cannot be read is left out, once, when asked to
function namedDirpathsOf({ settings, log }: IndexBuild): string[] {
  const told = new Set<string>()
  const onUnresolvable = (_dirpath: string, error: Error) => {
    if (!isUnreadableError(error) && !isDeadPathError(error)) {
      throw error
    }
    if (isUnreadableError(error) && settings.printScanErrors && !told.has(error.message)) {
      told.add(error.message)
      log(`Left out of the includes: ${error.message}`)
    }
  }
  const dirpaths = settings.include.flatMap(alternativesOfGlob).flatMap((glob) => {
    return resolveDirpathGlobs([glob], onUnresolvable)
  })
  return uniq(dirpaths).sort()
}

// Whether a walk of the root comes to the directory: it is below it, and no
// directory from the one to the other is ignored
function isReached(
  dirpath: string,
  { from: root, isWalked }: { from: string; isWalked: (dirpath: string) => boolean }
): boolean {
  const below = belowDirectory(root)(dirpath)
  if (!below) {
    return false
  }
  const names = below.split('/')
  // a root as `C:/` ends in a slash
  const prefix = root.endsWith('/') ? root : `${root}/`
  const between = names.map((_name, i) => {
    return `${prefix}${names.slice(0, i + 1).join('/')}`
  })
  return [root, ...between].every(isWalked)
}

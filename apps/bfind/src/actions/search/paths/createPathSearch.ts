import { FILE_LIST_FILENAME } from '../../../constants'
import type { PathGlob } from './pathGlobs'
import type { PathGlobs } from './pathGlobs'
import type { SearchOptions } from '../SearchOptions'
import { basenameGlobsOf } from './pathGlobs'
import { extensionsOf } from './extensionsOf'
import { belowDirectory } from '../../../util/belowDirectory'
import fs from 'node:fs'
import { isDeadPathError } from '@bemoje/fs/isDeadPathError'
import { isUnreadableError } from '@bemoje/fs/isUnreadableError'
import { normalizeFileExtension } from '../../../util/normalizeFileExtension'
import { pathGlobsOf } from './pathGlobs'
import picomatch from 'picomatch'
import { readJsonFile } from '../../../util/readJsonFile'
import { toError } from '@bemoje/fn/toError'
import upath from 'upath'

type PathMatcher = (fspath: string) => boolean

// Takes all of the path, and its part below the directory searched, which is
// all of it without one: both in the case of the search
type GlobMatcher = (casedPath: string, casedBelow: string) => boolean

/**
 * Searches the paths of the index in `indexDirpath`, which are in memory: the files whose path has the globs of the
 * path, whose name has those of the name, of the extensions asked for, in the directory of the search, which is the
 * current working directory unless one is given. Every path is looked at for every search: nothing is missed, and it
 * takes a few milliseconds for 50 000 paths. Not by the contents of the files: those are read for the files found
 * here. A path below the current working directory is given relative to it, any other one absolute, as all are when
 * that is asked for.
 */
export function createPathSearch(indexDirpath: string): (options: SearchOptions) => string[] {
  const fspaths = readJsonFile(upath.join(indexDirpath, FILE_LIST_FILENAME)) as string[]
  // made once, for the first search that needs them
  let lowerCasedPaths: string[] | undefined

  return (options) => {
    const { caseInsensitive = false } = options
    const cased = (text: string) => {
      return caseInsensitive ? text.toLowerCase() : text
    }
    const { hasEveryWanted, hasAnIgnored } = globMatchersOf(pathGlobsOf(options), { caseInsensitive })
    const name = globMatchersOf(basenameGlobsOf(options), { caseInsensitive })
    // A path that has a glob below the directory searched has it in all of it
    let withWanted = fspaths
    if (hasEveryWanted) {
      const casedPaths = caseInsensitive ? (lowerCasedPaths ??= fspaths.map(cased)) : fspaths
      withWanted = fspaths.filter((_, i) => {
        return hasEveryWanted(casedPaths[i], casedPaths[i])
      })
    }

    const belowSearched = belowDirectory(writtenAsIndexed(upath.resolve(options.cwd ?? '.')))
    const isSearched: PathMatcher = (fspath) => {
      return belowSearched(fspath) !== undefined
    }
    const matcherBy = (hasGlobs: GlobMatcher): PathMatcher => {
      return (fspath) => {
        // there is one: what is not in the directory searched is left out first
        return hasGlobs(cased(fspath), cased(belowSearched(fspath)!))
      }
    }
    const matcherByName = (hasGlobs: GlobMatcher): PathMatcher => {
      return (fspath) => {
        const casedName = cased(upath.basename(fspath))
        return hasGlobs(casedName, casedName)
      }
    }
    const extensions = extensionsOf(options)
    const matchers = [
      matcherOfExtensions(extensions.wanted),
      not(matcherOfExtensions(extensions.ignored)),
      isSearched,
      hasEveryWanted ? matcherBy(hasEveryWanted) : undefined,
      hasAnIgnored ? not(matcherBy(hasAnIgnored)) : undefined,
      name.hasEveryWanted ? matcherByName(name.hasEveryWanted) : undefined,
      name.hasAnIgnored ? not(matcherByName(name.hasAnIgnored)) : undefined,
    ].filter((isMatch) => {
      return isMatch !== undefined
    })
    const found = matchers.reduce((found, isMatch) => {
      return found.filter(isMatch)
    }, withWanted)

    return options.absolute ? found : found.map(shortenedFrom(writtenAsIndexed(upath.resolve('.'))))
  }
}

// The index has each directory as it is on disk, and this one may be reached
// through a link, as a junction. One that cannot be resolved stays as it is. A
// share is not asked: it can take seconds to answer, at each key of the prompt
function writtenAsIndexed(dirpath: string): string {
  if (dirpath.startsWith('//')) {
    return dirpath
  }
  try {
    return upath.toUnix(fs.realpathSync.native(dirpath))
  } catch (error) {
    const failure = toError(error)
    if (!isDeadPathError(failure) && !isUnreadableError(failure)) {
      throw failure
    }
    return dirpath
  }
}

// Relative to the directory what is below it, so no path climbs out with `..`
function shortenedFrom(dirpath: string): (fspath: string) => string {
  const below = belowDirectory(dirpath)
  return (fspath) => {
    return below(fspath) || fspath
  }
}

function not(isMatch: PathMatcher | undefined): PathMatcher | undefined {
  return isMatch
    ? (fspath) => {
        return !isMatch(fspath)
      }
    : undefined
}

function globMatchersOf(
  globs: PathGlobs,
  { caseInsensitive }: { caseInsensitive: boolean }
): { hasEveryWanted?: GlobMatcher; hasAnIgnored?: GlobMatcher } {
  const wanted = globs.wanted.map((alternatives) => {
    return alternatives.map((glob) => {
      return matcherOfGlob(glob, { caseInsensitive })
    })
  })
  const ignored = globs.ignored.map((glob) => {
    return matcherOfGlob(glob, { caseInsensitive })
  })
  const hasEveryWanted: GlobMatcher = (casedPath, casedBelow) => {
    return wanted.every((alternatives) => {
      return alternatives.some((hasGlob) => {
        return hasGlob(casedPath, casedBelow)
      })
    })
  }
  const hasAnIgnored: GlobMatcher = (casedPath, casedBelow) => {
    return ignored.some((hasGlob) => {
      return hasGlob(casedPath, casedBelow)
    })
  }
  return {
    hasEveryWanted: wanted.length ? hasEveryWanted : undefined,
    hasAnIgnored: ignored.length ? hasAnIgnored : undefined,
  }
}

// A plain glob is found anywhere below the directory searched. One with
// wildcards must match that part to its end, at any depth. An absolute one is
// of all of the path: a plain one is its start
function matcherOfGlob(
  { pattern, isPlain }: PathGlob,
  { caseInsensitive }: { caseInsensitive: boolean }
): GlobMatcher {
  const isAbsolute = upath.isAbsolute(pattern)
  if (isPlain) {
    const word = caseInsensitive ? pattern.toLowerCase() : pattern
    return (casedPath, casedBelow) => {
      return casedBelow.includes(word) || (isAbsolute && casedPath.startsWith(word))
    }
  }
  const regex = picomatch.makeRe(isAbsolute ? pattern : `**/${pattern}`, { dot: true, nocase: caseInsensitive })
  return (casedPath, casedBelow) => {
    return regex.test(isAbsolute ? casedPath : casedBelow)
  }
}

// With or without the dot, in any case
function matcherOfExtensions(exts: readonly string[]): PathMatcher | undefined {
  const wanted = new Set(exts.map(normalizeFileExtension).filter(Boolean))
  return wanted.size
    ? (fspath) => {
        return wanted.has(upath.extname(fspath).toLowerCase())
      }
    : undefined
}

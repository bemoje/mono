import { FILE_LIST_FILENAME } from '../../../constants'
import type { PathGlob } from './pathGlobs'
import type { PathGlobs } from './pathGlobs'
import type { PathRegexes } from './pathRegexes'
import type { SearchOptions } from '../SearchOptions'
import { extensionsOf } from './extensionsOf'
import { belowDirectory } from '../../../util/belowDirectory'
import fs from 'node:fs'
import { isDeadPathError } from '@bemoje/fs/isDeadPathError'
import { isUnreadableError } from '@bemoje/fs/isUnreadableError'
import { isAbsoluteGlob } from '../../../util/isAbsoluteGlob'
import { normalizeFileExtension } from '../../../util/normalizeFileExtension'
import { pathGlobsOf } from './pathGlobs'
import { pathAnywhereGlobsOf } from './pathAnywhereGlobs'
import { pathRegexesOf } from './pathRegexes'
import { readJsonFile } from '../../../util/readJsonFile'
import { toError } from '@bemoje/fn/toError'
import upath from 'upath'

type PathMatcher = (fspath: string) => boolean

// Takes all of the path, and its part below the directory searched, which is
// all of it without one: both in the case of the search
type AnywhereGlobMatcher = (casedPath: string, casedBelow: string) => boolean

/**
 * Searches the paths of the index in `indexDirpath`, which are in memory: the files whose path has the globs found anywhere,
 * that the globs are of and the regexes match, of the extensions asked for, in the directory of the search, which is
 * the current working directory unless one is given. Every path is looked at for every search: nothing is missed, and it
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
    const { hasEveryWanted, hasAnIgnored } = anywhereGlobMatchersOf(options)
    // What has such a glob below the directory searched has it in all of its path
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
    const matcherBy = (hasAnywhereGlobs: AnywhereGlobMatcher): PathMatcher => {
      return (fspath) => {
        // there is one: what is not in the directory searched is left out first
        return hasAnywhereGlobs(cased(fspath), cased(belowSearched(fspath)!))
      }
    }
    // there is one, as above
    const ofGlobs = globMatchersOf(pathGlobsOf(options), (fspath) => {
      return belowSearched(fspath)!
    })
    const ofRegexes = regexMatchersOf(pathRegexesOf(options), (fspath) => {
      return belowSearched(fspath)!
    })
    const extensions = extensionsOf(options)
    const matchers = [
      matcherOfExtensions(extensions.wanted),
      not(matcherOfExtensions(extensions.ignored)),
      isSearched,
      hasEveryWanted ? matcherBy(hasEveryWanted) : undefined,
      hasAnIgnored ? not(matcherBy(hasAnIgnored)) : undefined,
      ofGlobs.hasEveryWanted,
      not(ofGlobs.hasAnIgnored),
      ofRegexes.matchesEveryWanted,
      not(ofRegexes.matchesAnIgnored),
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

// Found anywhere below the directory searched. An absolute one is the start of
// all of the path
function anywhereGlobMatchersOf(options: SearchOptions): {
  hasEveryWanted?: AnywhereGlobMatcher
  hasAnIgnored?: AnywhereGlobMatcher
} {
  const { wanted, ignored } = pathAnywhereGlobsOf(options)
  const matcherOfAnywhereGlob = (anywhereGlob: string): AnywhereGlobMatcher => {
    const word = options.caseInsensitive ? anywhereGlob.toLowerCase() : anywhereGlob
    return isAbsoluteGlob(word)
      ? (casedPath) => {
          return casedPath.startsWith(word)
        }
      : (_casedPath, casedBelow) => {
          return casedBelow.includes(word)
        }
  }
  const ofWanted = wanted.map(matcherOfAnywhereGlob)
  const ofIgnored = ignored.map(matcherOfAnywhereGlob)
  const hasEveryWanted: AnywhereGlobMatcher = (casedPath, casedBelow) => {
    return ofWanted.every((has) => {
      return has(casedPath, casedBelow)
    })
  }
  const hasAnIgnored: AnywhereGlobMatcher = (casedPath, casedBelow) => {
    return ofIgnored.some((has) => {
      return has(casedPath, casedBelow)
    })
  }
  return {
    hasEveryWanted: ofWanted.length ? hasEveryWanted : undefined,
    hasAnIgnored: ofIgnored.length ? hasAnIgnored : undefined,
  }
}

// Of the path below the directory searched, an absolute one of all of it. One
// of a directory is of a file below such a directory
function globMatchersOf(
  { wanted, ignored }: PathGlobs,
  belowSearched: (fspath: string) => string
): { hasEveryWanted?: PathMatcher; hasAnIgnored?: PathMatcher } {
  const isOf = (glob: PathGlob): PathMatcher => {
    return (fspath) => {
      const searched = glob.isAbsolute ? fspath : belowSearched(fspath)
      return glob.isOfDirectory ? directoriesOf(searched).some(glob.isOf) : glob.isOf(searched)
    }
  }
  const ofWanted = wanted.map((alternatives) => {
    return alternatives.map(isOf)
  })
  const ofIgnored = ignored.map(isOf)
  const hasEveryWanted: PathMatcher = (fspath) => {
    return ofWanted.every((alternatives) => {
      return alternatives.some((isMatch) => {
        return isMatch(fspath)
      })
    })
  }
  const hasAnIgnored: PathMatcher = (fspath) => {
    return ofIgnored.some((isMatch) => {
      return isMatch(fspath)
    })
  }
  return {
    hasEveryWanted: ofWanted.length ? hasEveryWanted : undefined,
    hasAnIgnored: ofIgnored.length ? hasAnIgnored : undefined,
  }
}

// Each directory of the path of a file, from the first: what is before a slash
function directoriesOf(filepath: string): string[] {
  const directories: string[] = []
  for (let at = filepath.indexOf('/', 1); at !== -1; at = filepath.indexOf('/', at + 1)) {
    directories.push(filepath.slice(0, at))
  }
  return directories
}

function regexMatchersOf(
  { wanted, ignored }: PathRegexes,
  belowSearched: (fspath: string) => string
): { matchesEveryWanted?: PathMatcher; matchesAnIgnored?: PathMatcher } {
  const matchesEveryWanted: PathMatcher = (fspath) => {
    const below = belowSearched(fspath)
    return wanted.every((regex) => {
      return regex.test(below)
    })
  }
  const matchesAnIgnored: PathMatcher = (fspath) => {
    const below = belowSearched(fspath)
    return ignored.some((regex) => {
      return regex.test(below)
    })
  }
  return {
    matchesEveryWanted: wanted.length ? matchesEveryWanted : undefined,
    matchesAnIgnored: ignored.length ? matchesAnIgnored : undefined,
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

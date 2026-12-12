import type { Config } from '../../../config'
import { FILE_LIST_FILENAME } from '../../../constants'
import type { PathGlob } from './pathGlobs'
import type { SearchOptions } from '../SearchOptions'
import { alternatives } from '../../../util/alternatives'
import { createMatcher } from '../../../util/createMatcher'
import fs from 'fs-extra'
import { getFileTypes } from '../../../util/getFileTypes'
import { isWindows } from '@bemoje/os/isWindows'
import { normalizeFileExtension } from '../../../util/normalizeFileExtension'
import { pathGlobsOf } from './pathGlobs'
import picomatch from 'picomatch'
import upath from 'upath'

/** Whether a path is one that a search asks for, by one of its options. */
type PathMatcher = (fspath: string) => boolean

/**
 * Whether a path has a glob. `casedPath` is all of the path, and `casedBelow` its part below the directory searched,
 * which is all of it without one: both in the case of the search.
 */
type GlobMatcher = (casedPath: string, casedBelow: string) => boolean

/**
 * Searches the paths of the index in `indexDirpath`, which are in memory: the files whose path has every glob of
 * `path` and none of `ignorePath` (`pathGlobsOf`), of the extensions and types wanted and of none ignored, in the
 * directory of the search. Every path is looked at for every search: nothing is missed, and it takes a few
 * milliseconds for 50 000 paths. Not by the contents of the files (`file`): `ContentSearch` reads the files found
 * here.
 */
export function createPathSearch(config: Config, indexDirpath: string): (options: SearchOptions) => string[] {
  const { caseInsensitive } = config
  const cased = (text: string) => {
    return caseInsensitive ? text.toLowerCase() : text
  }
  const fspaths = fs.readJsonSync(upath.join(indexDirpath, FILE_LIST_FILENAME)) as string[]
  const casedPaths = caseInsensitive ? fspaths.map(cased) : fspaths
  const types = getFileTypes(config)

  return (options) => {
    const { hasEveryWanted, hasAnIgnored } = globMatchersOf(options, caseInsensitive)
    // A path that has a glob below the directory searched has it in all of it, which is cased already
    const withWanted = hasEveryWanted
      ? fspaths.filter((_, i) => {
          return hasEveryWanted(casedPaths[i], casedPaths[i])
        })
      : fspaths

    const dirpath = options.cwd !== undefined || options.relative ? upath.resolve(options.cwd ?? '.') : undefined
    const matcherBy = (hasGlobs: GlobMatcher): PathMatcher => {
      return (fspath) => {
        const casedPath = cased(fspath)
        return hasGlobs(casedPath, dirpath ? cased(upath.relative(dirpath, fspath)) : casedPath)
      }
    }
    const matchers = [
      matcherOfExtensions(options.ext ?? []),
      not(matcherOfExtensions(options.ignoreExt ?? [])),
      matcherOfTypes(options.type ?? [], types, caseInsensitive),
      not(matcherOfTypes(options.ignoreType ?? [], types, caseInsensitive)),
      dirpath ? matcherOfDirectory(dirpath) : undefined,
      dirpath && hasEveryWanted ? matcherBy(hasEveryWanted) : undefined,
      hasAnIgnored ? not(matcherBy(hasAnIgnored)) : undefined,
    ].filter((isMatch) => {
      return isMatch !== undefined
    })
    const found = matchers.reduce((found, isMatch) => {
      return found.filter(isMatch)
    }, withWanted)

    return options.relative
      ? found.map((fspath) => {
          return upath.relative(process.cwd(), fspath)
        })
      : found
  }
}

/** Whether a path is not one that the matcher takes. Nothing without a matcher. */
function not(isMatch: PathMatcher | undefined): PathMatcher | undefined {
  return isMatch
    ? (fspath) => {
        return !isMatch(fspath)
      }
    : undefined
}

/**
 * What tells whether a path has every glob of the path that the options want, by any of its alternatives, and whether
 * it has one that they ignore. Nothing for a side without globs.
 */
function globMatchersOf(
  options: SearchOptions,
  caseInsensitive: boolean
): { hasEveryWanted?: GlobMatcher; hasAnIgnored?: GlobMatcher } {
  const globs = pathGlobsOf(options)
  const wanted = globs.wanted.map((alternatives) => {
    return alternatives.map((glob) => {
      return matcherOfGlob(glob, caseInsensitive)
    })
  })
  const ignored = globs.ignored.map((glob) => {
    return matcherOfGlob(glob, caseInsensitive)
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

/**
 * Whether a path has the glob. A plain one is found anywhere in the part below the directory searched. One with
 * wildcards must match that part to its end, at any depth, or all of the path when it is absolute.
 */
function matcherOfGlob({ pattern, isPlain }: PathGlob, caseInsensitive: boolean): GlobMatcher {
  if (isPlain) {
    const word = caseInsensitive ? pattern.toLowerCase() : pattern
    return (_, casedBelow) => {
      return casedBelow.includes(word)
    }
  }
  const isAbsolute = upath.isAbsolute(pattern)
  const regex = picomatch.makeRe(isAbsolute ? pattern : `**/${pattern}`, { dot: true, nocase: caseInsensitive })
  return (casedPath, casedBelow) => {
    return regex.test(isAbsolute ? casedPath : casedBelow)
  }
}

/** Whether a path has one of the extensions: each may be alternatives (`ts|json`). Nothing without extensions. */
function matcherOfExtensions(exts: string[]): PathMatcher | undefined {
  const wanted = new Set(exts.flatMap(alternatives).map(normalizeFileExtension).filter(Boolean))
  return wanted.size
    ? (fspath) => {
        return wanted.has(upath.extname(fspath).toLowerCase())
      }
    : undefined
}

/**
 * Whether a path is a file of one of the types, each of which may be alternatives (`ts|css`): the name of the file
 * matches a glob of the type. A type that is not known, as one not typed to its end, has no files. Nothing without
 * types.
 */
function matcherOfTypes(
  names: string[],
  types: Record<string, readonly string[]>,
  caseInsensitive: boolean
): PathMatcher | undefined {
  if (!names.length) {
    return undefined
  }
  const globs = names.flatMap(alternatives).flatMap((name) => {
    return types[name] ?? []
  })
  const isOfType = createMatcher([], globs, caseInsensitive)
  return (fspath) => {
    return isOfType(upath.basename(fspath))
  }
}

/** Whether a path is the directory or below it. */
function matcherOfDirectory(dirpath: string): PathMatcher {
  // Windows paths ignore case: the drive letter of the cwd can be either
  const cased = (fspath: string) => {
    return isWindows() ? fspath.toLowerCase() : fspath
  }
  const dir = cased(dirpath)
  // Not a sibling that starts with the same name: /a/bc is not in /a/b
  const prefix = dir.endsWith('/') ? dir : `${dir}/`
  return (fspath) => {
    return cased(fspath) === dir || cased(fspath).startsWith(prefix)
  }
}

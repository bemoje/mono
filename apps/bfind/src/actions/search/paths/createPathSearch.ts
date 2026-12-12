import type { Config } from '../../../config'
import { FILE_LIST_FILENAME } from '../../../constants'
import type { SearchOptions } from '../SearchOptions'
import { alternatives } from '../../../util/alternatives'
import { createMatcher } from '../../../util/createMatcher'
import fs from 'fs-extra'
import { getFileTypes } from '../../../util/getFileTypes'
import { isWindows } from '@bemoje/os/isWindows'
import { normalizeFileExtension } from '../../../util/normalizeFileExtension'
import picomatch from 'picomatch'
import upath from 'upath'

/** Whether a path is one that a search asks for, by one of its options. */
type PathMatcher = (fspath: string) => boolean

/**
 * Searches the paths of the index in `indexDirpath`, which are in memory: the files whose path has every term of
 * `path` anywhere in it (every file, without one), matching `glob`, of the extensions and types and in the directory
 * of the search. Every path is looked at for every search: no term is missed, and it takes a few milliseconds for
 * 50 000 paths. Not by the contents of the files (`file`, `regex`): `createContentSearch` reads the files found here.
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
    // A term has one of its alternatives (`.ts|.mjs`)
    const terms = (options.path ?? [])
      .map((term) => {
        return alternatives(cased(term))
      })
      .filter((alts) => {
        return alts.length
      })
    const hasTerms = (casedPath: string) => {
      return terms.every((alts) => {
        return alts.some((alt) => {
          return casedPath.includes(alt)
        })
      })
    }
    const withTerms = terms.length
      ? fspaths.filter((_, i) => {
          return hasTerms(casedPaths[i])
        })
      : fspaths

    const dirpath = options.cwd !== undefined || options.relative ? upath.resolve(options.cwd ?? '.') : undefined
    const matchers = [
      matcherOfExtensions(options.ext ?? []),
      matcherOfTypes(options.type ?? [], types, caseInsensitive),
      dirpath ? matcherOfDirectory(dirpath) : undefined,
      // Of a path in the directory searched, only the part below it has the terms: not the directory itself
      dirpath && terms.length
        ? (fspath: string) => {
            return hasTerms(cased(upath.relative(dirpath, fspath)))
          }
        : undefined,
      options.glob ? matcherOfGlob(options.glob, dirpath, caseInsensitive) : undefined,
    ].filter((isMatch) => {
      return isMatch !== undefined
    })
    const found = matchers.reduce((found, isMatch) => {
      return found.filter(isMatch)
    }, withTerms)

    return options.relative
      ? found.map((fspath) => {
          return upath.relative(process.cwd(), fspath)
        })
      : found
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

/**
 * Whether a path matches the glob. One that is not absolute matches at any depth: of a path in the directory
 * searched (`dirpath`), in the part below it.
 */
function matcherOfGlob(glob: string, dirpath: string | undefined, caseInsensitive: boolean): PathMatcher {
  const unixGlob = upath.toUnix(glob)
  const isAbsolute = upath.isAbsolute(unixGlob)
  const isMatch = picomatch(isAbsolute ? unixGlob : `**/${unixGlob}`, { dot: true, nocase: caseInsensitive })
  return (fspath) => {
    return isMatch(dirpath && !isAbsolute ? upath.relative(dirpath, fspath) : fspath)
  }
}

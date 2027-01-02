import { FILE_LIST_FILENAME } from '../../../constants'
import type { AnywhereAlternative } from './pathAnywhereGlobs'
import type { PathGlob } from './pathGlobs'
import type { SearchOptions } from '../SearchOptions'
import { escapeRegExp } from 'es-toolkit/string/escapeRegExp'
import { extensionsOf } from './extensionsOf'
import { belowDirectory } from '../../../util/belowDirectory'
import fs from 'node:fs'
import { isDeadPathError } from '@bemoje/fs/isDeadPathError'
import { isUnreadableError } from '@bemoje/fs/isUnreadableError'
import { isAbsoluteGlob } from '../../../util/isAbsoluteGlob'
import { keepingLastUsed } from './keepingLastUsed'
import { normalizeFileExtension } from '../../../util/normalizeFileExtension'
import { pathGlobsOf } from './pathGlobs'
import { pathAnywhereGlobsOf } from './pathAnywhereGlobs'
import { pathRegexesOf } from './pathRegexes'
import { readJsonFile } from '../../../util/readJsonFile'
import { toError } from '@bemoje/fn/toError'
import upath from 'upath'

type PathMatcher = (fspath: string) => boolean

// Whether the path at this place in the index is of one term of the search line
type Term = (i: number) => boolean

// Of the terms of the prompt: those used last
const MAX_KEPT_TERMS = 50

// A set in brackets, which is one character
const SET = /\[[^[\]]*\]/g

// Left of these, what is written may be no text that every match has
const UNSURE = /[[\]{}()|"]/

// `+` too: after a set it says how often the set is
const BETWEEN_TEXTS = /[*?+/]/

const ONLY_DOTS = /^\.*$/

const ASCII = /^[\x20-\x7e]*$/

/**
 * Searches the paths of the index in `indexDirpath`, which are in memory: the files whose path has the globs found
 * anywhere, that the globs are of and the regexes match, of the extensions asked for, in the directory of the search,
 * which is the current working directory unless one is given. Every path is looked at for every search: nothing is
 * missed, and it takes a few milliseconds for 50 000 paths. Not by the contents of the files: those are read for the
 * files found here. A path below the current working directory is given relative to it, any other one absolute, as all
 * are when that is asked for.
 */
export function createPathSearch(
  indexDirpath: string,
  {
    keepTermResults,
  }: {
    /** keep what each term found, so the next search computes only the terms that are new, as for a prompt */
    keepTermResults?: boolean
  } = {}
): (options: SearchOptions) => string[] {
  const fspaths = readJsonFile(upath.join(indexDirpath, FILE_LIST_FILENAME)) as string[]
  // made once, for the first search that needs them
  let lowerCasedPaths: string[] | undefined
  // gone with this search, which is of one index
  const kept = keepTermResults ? keepingLastUsed<Uint8Array>(MAX_KEPT_TERMS) : undefined

  return (options) => {
    const { caseInsensitive = false } = options
    const cased = (text: string) => {
      return caseInsensitive ? text.toLowerCase() : text
    }
    const casedPaths = caseInsensitive ? (lowerCasedPaths ??= fspaths.map(cased)) : fspaths
    const dirpath = writtenAsIndexed(upath.resolve(options.cwd ?? '.'))
    const belowSearched = belowDirectory(dirpath)
    // empty for a path that is not searched, which is left out anyway
    const below = (fspath: string) => {
      return belowSearched(fspath) ?? ''
    }
    // The same term, of which the result is kept. The key is all it depends on
    const keptAs = (term: Term, ...key: string[]): Term => {
      if (!kept) {
        return term
      }
      const result = kept(JSON.stringify([...key, dirpath, caseInsensitive]), () => {
        return new Uint8Array(fspaths.length).map((_, i) => {
          return Number(term(i))
        })
      })
      return (i) => {
        return result[i] === 1
      }
    }

    // A text is found anywhere below the directory searched, and an absolute
    // one at the start of the whole path
    const termOfText = (text: string): Term => {
      const word = cased(text)
      // Without a slash, and not in the path of the directory: where a searched
      // path has it, it is below. That saves cutting and casing each path
      const isOnlyBelow = !word.includes('/') && !dirpath.toLowerCase().includes(word.toLowerCase())
      const term: Term = isAbsoluteGlob(word)
        ? (i) => {
            return casedPaths[i].startsWith(word)
          }
        : (i) => {
            // all of the path first: that is quick
            return casedPaths[i].includes(word) && (isOnlyBelow || cased(below(fspaths[i])).includes(word))
          }
      return keptAs(term, 'text', text)
    }
    const termOfGlob = (glob: PathGlob): Term => {
      const texts = textsEveryMatchHas(glob.pattern, { caseInsensitive })
      const isOf = matcherOfPathGlob(glob, below)
      return keptAs(
        (i) => {
          const hasTexts = texts.every((text) => {
            return casedPaths[i].includes(text)
          })
          return hasTexts && isOf(fspaths[i])
        },
        'glob',
        glob.pattern
      )
    }
    const termOfRegex = (regex: RegExp): Term => {
      return keptAs(
        (i) => {
          return regex.test(below(fspaths[i]))
        },
        'regex',
        String(regex)
      )
    }
    const termOfAlternative = (alternative: AnywhereAlternative): Term => {
      return typeof alternative === 'string' ? termOfText(alternative) : termOfGlob(alternative)
    }
    // None for no extension. With or without the dot, in any case
    const termsOfExtensions = (written: readonly string[]): Term[] => {
      const exts = new Set(written.map(normalizeFileExtension).filter(Boolean))
      const term: Term = (i) => {
        return exts.has(upath.extname(fspaths[i]).toLowerCase())
      }
      return exts.size ? [keptAs(term, 'ext', ...exts)] : []
    }

    const anywhere = pathAnywhereGlobsOf(options)
    const globs = pathGlobsOf(options)
    const regexes = pathRegexesOf(options)
    const extensions = extensionsOf(options)
    // A path found has a term of each of those wanted, and none of the ignored
    const wanted = [
      ...anywhere.wanted.map((alternatives) => {
        return alternatives.map(termOfAlternative)
      }),
      ...termsOfExtensions(extensions.wanted).map((term) => {
        return [term]
      }),
      ...globs.wanted.map((alternatives) => {
        return alternatives.map(termOfGlob)
      }),
      ...regexes.wanted.map((regex) => {
        return [termOfRegex(regex)]
      }),
    ]
    const ignored = [
      ...termsOfExtensions(extensions.ignored),
      ...anywhere.ignored.map(termOfAlternative),
      ...globs.ignored.map(termOfGlob),
      ...regexes.ignored.map(termOfRegex),
    ]
    const isSearched = keptAs((i) => {
      return belowSearched(fspaths[i]) !== undefined
    }, 'directory')

    const found = fspaths.filter((_fspath, i) => {
      const isOfPath = (term: Term) => {
        return term(i)
      }
      const hasEveryWanted = wanted.every((alternatives) => {
        return alternatives.some(isOfPath)
      })
      return hasEveryWanted && isSearched(i) && !ignored.some(isOfPath)
    })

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

// Of the path below the directory searched, an absolute one of all of it
function matcherOfPathGlob(glob: PathGlob, belowSearched: (fspath: string) => string): PathMatcher {
  const isOf = glob.isOfDirectory ? matcherOfDirectoryGlob(glob) : glob.isOf
  return (fspath) => {
    return isOf(glob.isAbsolute ? fspath : belowSearched(fspath))
  }
}

// Of a file below a directory that the glob is of. Without wildcards, one
// expression says that of the whole path
function matcherOfDirectoryGlob({ exact, isAbsolute, expression, isOf }: PathGlob): PathMatcher {
  if (!exact) {
    return (fspath) => {
      return directoriesOf(fspath).some(isOf)
    }
  }
  const above = new RegExp(`${isAbsolute ? '^' : '(?:^|/)'}${escapeRegExp(exact)}/`, expression.flags)
  return (fspath) => {
    return above.test(fspath)
  }
}

// A path that lacks one of these is not of the glob, which is quicker to see
// than by its expression. None when that is not sure
function textsEveryMatchHas(pattern: string, { caseInsensitive }: { caseInsensitive?: boolean }): string[] {
  const plain = pattern.replaceAll(SET, '/')
  if (UNSURE.test(plain)) {
    return []
  }
  const texts = plain.split(BETWEEN_TEXTS).filter((text) => {
    return !ONLY_DOTS.test(text)
  })
  if (!caseInsensitive) {
    return texts
  }
  // of other characters, lower casing and an expression that ignores the case
  // differ in some
  return texts
    .filter((text) => {
      return ASCII.test(text)
    })
    .map((text) => {
      return text.toLowerCase()
    })
}

// Each directory of the path of a file, from the first: what is before a slash
function directoriesOf(filepath: string): string[] {
  const directories: string[] = []
  for (let at = filepath.indexOf('/', 1); at !== -1; at = filepath.indexOf('/', at + 1)) {
    directories.push(filepath.slice(0, at))
  }
  return directories
}

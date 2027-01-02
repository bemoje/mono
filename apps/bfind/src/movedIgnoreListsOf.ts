import { afterBarOfBefore } from './util/afterBarOfBefore'
import { cutAtBars } from './util/cutAtBars'
import { hasWildcard } from './util/hasWildcard'
import { isBarReadAsText } from './util/isBarReadAsText'
import { isStringArray } from '@bemoje/is/isStringArray'
import { isWindows } from '@bemoje/os/isWindows'
import picomatch from 'picomatch'
import { readGlob } from './util/readGlob'
import { splitNegation } from './util/splitNegation'
import { withoutGroups } from './util/withoutGroups'

// The glob lists, in the order they are written in: what each is of, and how
// one of its globs is written. An empty text is a glob that matched nothing
const GLOB_LISTS = {
  ignoreDirnamesGlob: { isOfDirectory: true, moved: movedName },
  ignoreDirpathsGlob: { isOfDirectory: true, moved: movedPath },
  ignoreFilepathsGlob: { isOfDirectory: false, moved: movedPath },
  ignoreFilenamesGlob: { isOfDirectory: false, moved: movedName },
  ignoreFileExtensionsGlob: { isOfDirectory: false, moved: movedExtension },
} as const

// These tested a part of a path: their `^` and `$` would be of the whole one
const PART_REGEX_LISTS = [
  'ignoreDirpathsRegex',
  'ignoreDirnamesRegex',
  'ignoreFilenamesRegex',
  'ignoreFileExtensionsRegex',
] as const

const HOW_REGEXES_ARE_WRITTEN =
  'Write what it says in ignoreRegex, then delete it. ignoreRegex is tested against the whole path with /, where ' +
  'a directory ends in /: a directory named x is /x/$, a file named x is /x$.'

const HOW_GLOBS_ARE_WRITTEN = 'Write what it says in ignore, then delete it.'

const HOW_ALL_BUT_IS_WRITTEN =
  'says all but some files, and moved, what is left would also ignore every directory so named. Write in ignore ' +
  'each name to ignore, in place of what to keep, where `name` beside `!name/` is of the files of one name alone, ' +
  'then delete it.'

const HOW_ALL_BUT_DIRECTORIES_IS_WRITTEN =
  'meant every directory but those of the pattern, and a ! now takes back out what is ignored, the opposite. Write ' +
  'in ignore the directories to ignore, each with a trailing /, then delete it.'

// `!(...)`, or a set as `[!a]` or `[^a]`
const ALL_BUT = /!\(|\[[!^]/

// a set with a `|` and other characters: a glob is cut at that `|` now
const SET_WITH_BAR = /\[(?!\|\])[^\]]*\|/

// a `|` that is a plain character in a glob
const BAR_CHARACTER = '[|]'

// A class, a run of stars, a `?` or a letter
const EXTENSION_TOKENS = /\[[^\]]*\]|\*+|\?|[a-z]/gi

type ListName = keyof typeof GLOB_LISTS

type Moved = { glob: string } | { problem: string }

type Glob = { list: ListName; isNegated: boolean; pattern: string }

/**
 * What the ignore lists of a config of before become: the globs, the regexes, and why one cannot be moved so that it
 * ignores what it did.
 */
export function movedIgnoreListsOf(
  lists: Readonly<Record<string, unknown>>,
  {
    namesAtTop = [],
  }: {
    /** the lists written in the first layout, where a `!` meant all but its pattern */
    namesAtTop?: readonly string[]
  } = {}
): {
  ignore: string[]
  ignoreRegex: string[]
  problems: { list: string; problem: string }[]
} {
  const ofGlobs = movedGlobListsOf(lists, namesAtTop)
  const { ignoreFilepathsRegex = [] } = lists
  return {
    ignore: ofGlobs.globs.map(({ list, isNegated, pattern }) => {
      return `${isNegated ? '!' : ''}${pattern}${GLOB_LISTS[list].isOfDirectory ? '/' : ''}`
    }),
    ignoreRegex: isStringArray(ignoreFilepathsRegex) ? ignoreFilepathsRegex : [],
    problems: [...ofGlobs.problems, ...takenOutProblemsOf(ofGlobs.globs), ...regexProblemsOf(lists)],
  }
}

function movedGlobListsOf(lists: Readonly<Record<string, unknown>>, namesAtTop: readonly string[]) {
  const globs: Glob[] = []
  const problems: { list: string; problem: string }[] = []
  for (const list of Object.keys(GLOB_LISTS) as ListName[]) {
    const { [list]: written = [] } = lists
    if (!isStringArray(written)) {
      problems.push({ list, problem: `It is not a list of globs. ${HOW_GLOBS_ARE_WRITTEN}` })
      continue
    }
    const isAtTop = namesAtTop.includes(list)
    for (const text of written) {
      const { pattern, isNegated } = splitNegation(text)
      for (const read of alternativesOfBefore(list, pattern)) {
        const moved = movedGlob(list, { pattern: read, isNegated, isAtTop })
        if ('problem' in moved) {
          problems.push({ list, problem: `\`${text}\` ${moved.problem}` })
        } else if (moved.glob) {
          globs.push({ list, isNegated, pattern: moved.glob })
        }
      }
    }
  }
  return { globs, problems }
}

// In an earlier version, the glob library took a `|` for a separator in some
// globs, and each alternative is then moved on its own. In other globs it was a
// plain character
function alternativesOfBefore(list: ListName, pattern: string): string[] {
  const cut = cutAtBars(pattern)
  if (cut.length < 2 || SET_WITH_BAR.test(pattern)) {
    return [pattern]
  }
  if (isBarReadAsText(pattern)) {
    return [cut.join(BAR_CHARACTER)]
  }
  const [first, ...others] = cut
  const isOfPath = GLOB_LISTS[list].moved === movedPath
  const read = others.map(afterBarOfBefore).filter((alternative) => {
    // such an alternative of a path did not match a slash, which every path has
    return isOfPath ? alternative !== '**' : !alternative.includes('/')
  })
  return [first, ...read].filter(Boolean)
}

function movedGlob(
  list: ListName,
  { pattern, isNegated, isAtTop }: { pattern: string; isNegated: boolean; isAtTop: boolean }
): Moved {
  if (pattern.includes('\\')) {
    return { problem: `has a backslash, which is a slash now. ${HOW_GLOBS_ARE_WRITTEN}` }
  }
  if (SET_WITH_BAR.test(pattern)) {
    return { problem: `has a set with a |, which now parts two globs. ${HOW_GLOBS_ARE_WRITTEN}` }
  }
  const { isOfDirectory } = GLOB_LISTS[list]
  // what is left of files would now also be every directory so named
  if (!isOfDirectory && (isNegated || ALL_BUT.test(pattern))) {
    return { problem: HOW_ALL_BUT_IS_WRITTEN }
  }
  if (isOfDirectory && isNegated && isAtTop) {
    return { problem: HOW_ALL_BUT_DIRECTORIES_IS_WRITTEN }
  }
  const moved = GLOB_LISTS[list].moved(pattern)
  return 'problem' in moved ? { problem: `${moved.problem} ${HOW_GLOBS_ARE_WRITTEN}` } : moved
}

// A name has no slash: one with it matched a name only past `**/`, which stays
// before a `!` that would else negate it
function movedName(pattern: string): Moved {
  if (pattern.endsWith('/')) {
    return { glob: '' }
  }
  const name = withoutGroups(pattern.replaceAll(/^(\*\*\/)+(?!!(?!\())/g, '').replaceAll(/(\/\*\*)+$/g, ''))
  return name.includes('/') ? { problem: 'is of a name, and would be of a path now.' } : { glob: name }
}

// It matched a whole path to its end: a relative one without `**/` only when a
// wildcard stood for the start of the path
function movedPath(pattern: string): Moved {
  const path = withoutGroups(pattern)
  if (path.endsWith('/')) {
    return { glob: '' }
  }
  if (path === '**' || path.startsWith('**/') || readGlob(path).isAbsolute) {
    return { glob: path }
  }
  const unbarred = path.replaceAll(BAR_CHARACTER, '')
  const [start] = unbarred.split('/')
  // a `*` or a `?` alone takes no slash, and a whole path has one
  const isOfNoPath = !hasWildcard(start) || !/\/|\*\*|[([]/.test(unbarred)
  return isOfNoPath ? { glob: '' } : { problem: 'is neither absolute nor starts with `**/`.' }
}

// An extension is what follows the last dot of a name, which has something
// before it, in any case
function movedExtension(pattern: string): Moved {
  const extension = pattern.replaceAll(/^\./g, '')
  if (extension.includes('(') || /\{[^}]*\./.test(extension)) {
    return { problem: 'cannot be written as a glob of the name.' }
  }
  const isOfNoExtension =
    !extension || extension.includes('/') || (!hasWildcard(extension) && extension.includes('.'))
  if (isOfNoExtension) {
    return { glob: '' }
  }
  if (hasWildcard(extension) && picomatch.makeRe(extension).test('')) {
    return { problem: 'also ignored the files without an extension.' }
  }
  // a star alone took an extension of some length
  const stars = extension === '*' ? '+([^.])' : '*([^.])'
  const ofLastDot = extension.replaceAll(EXTENSION_TOKENS, (token) => {
    if (token.startsWith('*')) {
      return stars
    }
    return token === '?' ? '[^.]' : inAnyCase(token)
  })
  return { glob: `?*.${ofLastDot}` }
}

// Only where the platform matches the case, and for a letter or a set
function inAnyCase(token: string): string {
  if (isWindows()) {
    return token
  }
  const letters = token.startsWith('[') ? token.slice(1, -1) : token
  const cased = letters.replaceAll(/[a-z](-[a-z])?/gi, (range) => {
    return `${range.toLowerCase()}${range.toUpperCase()}`
  })
  return `[${cased}]`
}

// A `!` took out of its own list alone, and now takes out of all that is
// ignored. Only one of directories is moved, which takes no file with it
function takenOutProblemsOf(globs: readonly Glob[]): { list: string; problem: string }[] {
  const ofDirectories = globs.filter((glob) => {
    return GLOB_LISTS[glob.list].isOfDirectory
  })
  return ofDirectories
    .filter((glob) => {
      return glob.isNegated
    })
    .flatMap((out) => {
      const met = ofDirectories.find((glob) => {
        return !glob.isNegated && glob.list !== out.list && mayMeet(out.pattern, glob.pattern)
      })
      if (!met) {
        return []
      }
      const problem = `\`!${out.pattern}\` would now also take out what ${met.list} ignores. ${HOW_GLOBS_ARE_WRITTEN}`
      return [{ list: out.list, problem }]
    })
}

// Whether some name may be matched by both: by the last part of each. Two with
// wildcards are taken to
function mayMeet(one: string, other: string): boolean {
  const [ofOne, ofOther] = [one, other].map((glob) => {
    return bracesExpanded(glob).map((path) => {
      return path.slice(path.lastIndexOf('/') + 1)
    })
  })
  return ofOne.some((a) => {
    return ofOther.some((b) => {
      if (a === '**' || b === '**' || (hasWildcard(a) && hasWildcard(b))) {
        return true
      }
      const [glob, name] = hasWildcard(a) ? [a, b] : [b, a]
      return picomatch.makeRe(glob, { dot: true, nocase: !!isWindows() }).test(name)
    })
  })
}

// The names that the braces of a glob stand for
function bracesExpanded(glob: string): string[] {
  const braces = /\{([^{}]*,[^{}]*)\}/.exec(glob)
  if (!braces) {
    return [glob]
  }
  return braces[1].split(',').flatMap((choice) => {
    return bracesExpanded(`${glob.slice(0, braces.index)}${choice}${glob.slice(braces.index + braces[0].length)}`)
  })
}

function regexProblemsOf(lists: Readonly<Record<string, unknown>>): { list: string; problem: string }[] {
  const { ignoreFilepathsRegex = [] } = lists
  const ofParts = PART_REGEX_LISTS.filter((list) => {
    const { [list]: written = [] } = lists
    return !Array.isArray(written) || written.length > 0
  })
  return [
    ...ofParts.map((list) => {
      return { list, problem: `It tested a part of a path. ${HOW_REGEXES_ARE_WRITTEN}` }
    }),
    ...(isStringArray(ignoreFilepathsRegex)
      ? []
      : [{ list: 'ignoreFilepathsRegex', problem: `It is not a list of regexes. ${HOW_REGEXES_ARE_WRITTEN}` }]),
  ]
}

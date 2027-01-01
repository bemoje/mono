import { hasWildcard } from './util/hasWildcard'
import { isStringArray } from '@bemoje/is/isStringArray'
import { isWindows } from '@bemoje/os/isWindows'
import picomatch from 'picomatch'
import { readGlob } from './util/readGlob'
import { splitNegation } from './util/splitNegation'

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
  'keeps files of what is ignored, and moved, what is left would also ignore every directory so named. Write in ' +
  'ignore each name to ignore, in place of a ! for what to keep, where `name` beside `!name/` is of files alone, ' +
  'then delete it.'

// A class, a run of stars, a `?` or a letter
const EXTENSION_TOKENS = /\[[^\]]*\]|\*+|\?|[a-z]/gi

type ListName = keyof typeof GLOB_LISTS

type Moved = { glob: string } | { problem: string }

type Glob = { list: ListName; isNegated: boolean; pattern: string }

/**
 * What the ignore lists of a config of before become: the globs, the regexes, and why one cannot be moved so that it
 * ignores what it did.
 */
export function movedIgnoreListsOf(lists: Readonly<Record<string, unknown>>): {
  ignore: string[]
  ignoreRegex: string[]
  problems: { list: string; problem: string }[]
} {
  const ofGlobs = movedGlobListsOf(lists)
  const { ignoreFilepathsRegex = [] } = lists
  return {
    ignore: ofGlobs.globs.map(({ list, isNegated, pattern }) => {
      return `${isNegated ? '!' : ''}${pattern}${GLOB_LISTS[list].isOfDirectory ? '/' : ''}`
    }),
    ignoreRegex: isStringArray(ignoreFilepathsRegex) ? ignoreFilepathsRegex : [],
    problems: [...ofGlobs.problems, ...takenOutProblemsOf(ofGlobs.globs), ...regexProblemsOf(lists)],
  }
}

function movedGlobListsOf(lists: Readonly<Record<string, unknown>>) {
  const globs: Glob[] = []
  const problems: { list: string; problem: string }[] = []
  for (const list of Object.keys(GLOB_LISTS) as ListName[]) {
    const { [list]: written = [] } = lists
    if (!isStringArray(written)) {
      problems.push({ list, problem: `It is no list of globs. ${HOW_GLOBS_ARE_WRITTEN}` })
      continue
    }
    for (const text of written) {
      const { pattern, isNegated } = splitNegation(text)
      const moved = movedGlob(list, { pattern, isNegated })
      if ('problem' in moved) {
        problems.push({ list, problem: `\`${text}\` ${moved.problem}` })
      } else if (moved.glob) {
        globs.push({ list, isNegated, pattern: moved.glob })
      }
    }
  }
  return { globs, problems }
}

function movedGlob(list: ListName, { pattern, isNegated }: { pattern: string; isNegated: boolean }): Moved {
  if (pattern.includes('\\')) {
    return { problem: `has a backslash, which is a slash now. ${HOW_GLOBS_ARE_WRITTEN}` }
  }
  // what is left of files would now also be every directory so named
  const isAllBut = !GLOB_LISTS[list].isOfDirectory && (isNegated || pattern.includes('!('))
  if (isAllBut) {
    return { problem: HOW_ALL_BUT_IS_WRITTEN }
  }
  const moved = GLOB_LISTS[list].moved(pattern)
  return 'problem' in moved ? { problem: `${moved.problem} ${HOW_GLOBS_ARE_WRITTEN}` } : moved
}

// A name has no slash: one with it matched a name only past `**/`
function movedName(pattern: string): Moved {
  if (pattern.endsWith('/')) {
    return { glob: '' }
  }
  const name = withoutGroups(pattern.replaceAll(/^(\*\*\/)+/g, '').replaceAll(/(\/\*\*)+$/g, ''))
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
  const [start] = path.split('/')
  // a `*` or a `?` alone takes no slash, and a whole path has one
  const isOfNoPath = !hasWildcard(start) || !/\/|\*\*|[([]/.test(path)
  return isOfNoPath ? { glob: '' } : { problem: 'is neither absolute nor starts with `**/`.' }
}

// Plain parentheses were a group, which matched without them
function withoutGroups(glob: string): string {
  return hasWildcard(glob) ? glob : glob.replaceAll(/\(([^()|]*)\)/g, '$1')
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
  const isSet = token.startsWith('[')
  const [, not = '', letters] = isSet ? /^\[([!^]?)(.*)\]$/.exec(token)! : ['', '', token]
  const cased = letters.replaceAll(/[a-z](-[a-z])?/gi, (range) => {
    return `${range.toLowerCase()}${range.toUpperCase()}`
  })
  return `[${not}${cased}]`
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
  const names = [one, other].map((glob) => {
    return glob.slice(glob.lastIndexOf('/') + 1)
  })
  const [ofOne, ofOther] = names.map(bracesExpanded)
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
      : [{ list: 'ignoreFilepathsRegex', problem: `It is no list of regexes. ${HOW_REGEXES_ARE_WRITTEN}` }]),
  ]
}

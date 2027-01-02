import type { GivenOption } from '@bemoje/cli/GivenOption'
import type { ICommand } from '@bemoje/cli/ICommand'
import { MIN_PATH_CHARS } from './constants'
import { getCommandOptions } from '@bemoje/cli/getCommandOptions'
import { givenArgumentsOf } from '@bemoje/cli/givenArgumentsOf'
import { hasStarOrQuestionMark } from './util/hasStarOrQuestionMark'
import { escapeRegExp } from 'es-toolkit/string/escapeRegExp'
import { hasWildcard } from './util/hasWildcard'
import { isAbsoluteGlob } from './util/isAbsoluteGlob'
import { partition } from 'es-toolkit/array/partition'
import { pathGlobsOf } from './actions/search/paths/pathGlobs'
import picomatch from 'picomatch'
import { readGlob } from './util/readGlob'
import { splitNegation } from './util/splitNegation'
import { wantedLiteralsOf } from './actions/search/paths/pathGlobs'
import { withoutGroups } from './util/withoutGroups'
import upath from 'upath'

// The `|` between alternatives, as the search of before split them
const ALTERNATIVE_SEPARATOR = /\|(?![^()]*\))/

// A glob that is of no file, which one that found nothing becomes
const OF_NOTHING = '!**'

// One before `(` is of the glob itself
const NEGATED = /^!(?!\()/

// What a glob reads as other than itself
const SYNTAX = /[[(){}|"*?+,]/g

// What the library reads another way than a glob says on its face: a quote, a
// repeated group, and stars with more than a slash beside them
const ODD_SYNTAX = /"|\)[*+?{]|[^/]\*\*|\*\*[^/]/

// A slash within a set or a group, which a name may be matched by all the same
const ENCLOSED_SLASH = /[[({][^\])}]*\//

// The moves of an alternative: none where no glob finds the same
type MovedAlternative = (alternative: string) => string[] | undefined

/**
 * The globs and options of a search of before as those of now, which find the same files. A word with no option and a
 * value of `--filepath` is a glob without an option where that finds the same, and one of `--glob` where not, one of
 * `--basename` is one of the name, and `--text` is `--content-regex`. Where no glob may be without an option, as in a
 * default, each is one of `--glob`. Values that nothing written now finds the same by are told apart: what is moved
 * then lacks them, and is not to be used.
 */
export function movedSearchGiven(
  given: readonly GivenOption[],
  { search, isArgumentAllowed }: { search: ICommand; isArgumentAllowed: boolean }
): { moved: GivenOption[]; unwritable: string[] } {
  const optionOf = (name: string) => {
    return getCommandOptions(search).find((option) => {
      return option.name === name
    })!
  }
  const valuesOf = (...names: string[]) => {
    return given.flatMap((entry) => {
      return names.includes(nameOf(entry)) ? entry.values : []
    })
  }
  const [asArguments, ofPath] = partition(valuesOf('globs', 'filepath'), (value) => {
    return isArgumentAllowed && isFoundAsArgument(value)
  })
  const movedBy = (movedAlternative: MovedAlternative) => {
    return (value: string) => {
      return { value, globs: globsOf(value, movedAlternative) }
    }
  }
  const movedValues = [...ofPath.map(movedBy(globsOfPath)), ...valuesOf('basename').map(movedBy(globsOfName))]
  const globs = movedValues.flatMap((movedValue) => {
    return movedValue.globs ?? []
  })
  const unwritable = movedValues
    .filter((movedValue) => {
      return !movedValue.globs
    })
    .map(({ value }) => {
      return value
    })
  const others = given
    .filter((entry) => {
      return !['globs', 'filepath', 'basename'].includes(nameOf(entry))
    })
    .map((entry) => {
      return nameOf(entry) === 'text' ? { ...entry, option: optionOf('contentRegex') } : entry
    })
  const ofGlobs = globs.length
    ? [{ option: optionOf('glob'), rawName: '--glob', isNegated: false, values: globs }]
    : []
  const moved = [...givenArgumentsOf(search, asArguments.map(argumentGlobOf)), ...others, ...ofGlobs]
  return { moved, unwritable }
}

function nameOf({ option }: GivenOption): string {
  return option.name
}

// A plain text alone, but for one that finds less without an option, or negates
function isFoundAsArgument(written: string): boolean {
  const [alternative, ...others] = alternativesOf(splitNegation(written).pattern)
  const isPlainAlone = alternative !== undefined && !others.length && !picomatch.scan(alternative).isGlob
  // also one that a glob reads as plain, as `{*`: its wildcard would now count
  return (
    isPlainAlone &&
    !hasStarOrQuestionMark(alternative) &&
    !isAbsoluteAndBelow(alternative) &&
    !NEGATED.test(alternative)
  )
}

function argumentGlobOf(written: string): string {
  const { pattern, isNegated } = splitNegation(written)
  return `${isNegated ? '!' : ''}${alternativesOf(pattern)[0]}`
}

// One glob of the alternatives, none of a value without any. Undefined where no
// glob finds the same
function globsOf(written: string, movedAlternative: MovedAlternative): string[] | undefined {
  const { pattern, isNegated } = splitNegation(written)
  const alternatives = alternativesOf(pattern)
  const movedEach = alternatives.map(movedAlternative)
  if (movedEach.includes(undefined)) {
    return undefined
  }
  const moved = movedEach.flatMap((each) => {
    return each!.map(safeFromNegation)
  })
  if (moved.length) {
    // what found nothing was text of the path all the same, without which the
    // search may be refused as of too little
    const hasDropped = movedEach.some((each) => {
      return !each!.length
    })
    if (!isNegated && hasDropped && isTooLittle(moved.join('|'))) {
      return undefined
    }
    return [`${isNegated ? '!' : ''}${moved.join('|')}`]
  }
  // one that found nothing leaves nothing out, and else finds nothing
  return alternatives.length && !isNegated ? [OF_NOTHING] : []
}

function isTooLittle(glob: string): boolean {
  return wantedLiteralsOf(pathGlobsOf({ glob: [glob] })).join('').length < MIN_PATH_CHARS
}

// A `!` at the start of an alternative was a character of it
function safeFromNegation(glob: string): string {
  return NEGATED.test(glob) ? `**/${glob}` : glob
}

function alternativesOf(pattern: string): string[] {
  return upath.toUnix(pattern).split(ALTERNATIVE_SEPARATOR).filter(Boolean)
}

// A plain one was found anywhere, and an absolute one at the start too. One
// with wildcards matched to the end of the path, at any depth unless absolute
function globsOfPath(alternative: string): string[] | undefined {
  if (!picomatch.scan(alternative).isGlob) {
    const anywhere = withBelow(anyWith(alternative))
    if (!isAbsoluteGlob(alternative)) {
      return [anywhere]
    }
    const atStart = withBelow(`${escaped(alternative)}*`)
    return isAbsoluteAndBelow(alternative) ? [atStart, anywhere] : [atStart]
  }
  const glob = withoutGroups(alternative)
  // none matched a file, or a drive that the part below a directory never has
  const isOfNothing = !glob || glob.endsWith('/') || (readGlob(glob).isAbsolute && !upath.isAbsolute(glob))
  if (isOfNothing) {
    return []
  }
  if (isReadAlike(alternative, glob)) {
    return [glob]
  }
  // `**/` before it has the library match it again. An absolute one takes none
  if (!readGlob(alternative).isAbsolute) {
    return [`**/${alternative}`]
  }
  return hasWildcard(alternative) ? [alternative] : undefined
}

// Whether `glob`, as it is read now, is of what `alternative` was matched to
function isReadAlike(alternative: string, glob: string): boolean {
  return !ODD_SYNTAX.test(alternative) && (hasWildcard(glob) || !picomatch.scan(glob).isGlob || isReadAsText(glob))
}

// Whether the library matches it by its text alone, as a glob without wildcards
// is read now
function isReadAsText(glob: string): boolean {
  const unescaped = (source: string) => {
    return source.replaceAll(/\\([/}\]])/g, '$1')
  }
  const { source } = picomatch.makeRe(glob, { dot: true })
  return unescaped(source) === unescaped(`^(?:${escapeRegExp(glob)})$`)
}

// What is below a directory can have the start of an absolute path with one
// slash, but not that of a drive or of a share
function isAbsoluteAndBelow(alternative: string): boolean {
  return isAbsoluteGlob(alternative) && /^\/(?!\/)/.test(alternative)
}

// Of the name of a file alone, which has no slash
function globsOfName(alternative: string): string[] | undefined {
  if (!picomatch.scan(alternative).isGlob) {
    // a name may end in a dot, which `*` does not follow
    return alternative.includes('/') ? [] : [anyWith(alternative).replace(/\.\*$/, '[.]*')]
  }
  const name = withoutGroups(alternative)
    .replaceAll(/^(\*\*\/)+/g, '')
    .replaceAll(/(\/\*\*)+$/g, '')
  // the library found no name by `/**` after a `*`
  if (!name || /\*(\/\*\*)+$/.test(alternative)) {
    return []
  }
  if (name.includes('/')) {
    return ENCLOSED_SLASH.test(name) ? undefined : []
  }
  // stars in or beside a group can go past a slash, which a name has none of
  if (/[()]/.test(name) && name.includes('**')) {
    return undefined
  }
  if (isReadAlike(alternative, name)) {
    return [name]
  }
  return alternative.includes('/') ? undefined : [`**/${alternative}`]
}

// A file, or a directory above it
function withBelow(glob: string): string {
  return `${glob}{,/**}`
}

function anyWith(text: string): string {
  return `*${escaped(text)}*`
}

function escaped(text: string): string {
  return text.replaceAll(SYNTAX, '[$&]')
}

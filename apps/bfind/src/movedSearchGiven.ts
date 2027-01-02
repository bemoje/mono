import type { GivenOption } from '@bemoje/cli/GivenOption'
import type { ICommand } from '@bemoje/cli/ICommand'
import { getCommandOptions } from '@bemoje/cli/getCommandOptions'
import { givenArgumentsOf } from '@bemoje/cli/givenArgumentsOf'
import { hasStarOrQuestionMark } from './util/hasStarOrQuestionMark'
import { hasWildcard } from './util/hasWildcard'
import { isAbsoluteGlob } from './util/isAbsoluteGlob'
import { partition } from 'es-toolkit/array/partition'
import picomatch from 'picomatch'
import { readGlob } from './util/readGlob'
import { splitNegation } from './util/splitNegation'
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

/**
 * The globs and options of a search of before as those of now, which find the same files. A word with no option and a
 * value of `--filepath` is a glob without an option where that finds the same, and one of `--glob` where not, one of
 * `--basename` is one of the name, and `--text` is `--content-regex`. Where no glob may be without an option, as in a
 * default, each is one of `--glob`.
 */
export function movedSearchGiven(
  given: readonly GivenOption[],
  { search, isArgumentAllowed }: { search: ICommand; isArgumentAllowed: boolean }
): GivenOption[] {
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
  const globs = [
    ...ofPath.flatMap((value) => {
      return globsOf(value, globsOfPath)
    }),
    ...valuesOf('basename').flatMap((value) => {
      return globsOf(value, globsOfName)
    }),
  ]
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
  return [...givenArgumentsOf(search, asArguments.map(argumentGlobOf)), ...others, ...ofGlobs]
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

// One glob of the alternatives, none of a value without any
function globsOf(written: string, movedAlternative: (alternative: string) => string[]): string[] {
  const { pattern, isNegated } = splitNegation(written)
  const alternatives = alternativesOf(pattern)
  const moved = alternatives.flatMap(movedAlternative).map(safeFromExactReading).map(safeFromNegation)
  if (moved.length) {
    return [`${isNegated ? '!' : ''}${moved.join('|')}`]
  }
  // one that found nothing leaves nothing out, and else finds nothing
  return alternatives.length && !isNegated ? [OF_NOTHING] : []
}

// One that is a glob to the library alone, as with an unmatched `(`, would now
// be read as exactly that name
function safeFromExactReading(glob: string): string {
  const isReadExactly = !hasWildcard(glob) && picomatch.scan(glob).isGlob
  return isReadExactly && !isAbsoluteGlob(glob) ? `**/${glob}` : glob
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
function globsOfPath(alternative: string): string[] {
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
  return isOfNothing ? [] : [glob]
}

// What is below a directory can have the start of an absolute path with one
// slash, but not that of a drive or of a share
function isAbsoluteAndBelow(alternative: string): boolean {
  return isAbsoluteGlob(alternative) && /^\/(?!\/)/.test(alternative)
}

// Of the name of a file alone, which has no slash
function globsOfName(alternative: string): string[] {
  if (!picomatch.scan(alternative).isGlob) {
    return alternative.includes('/') ? [] : [anyWith(alternative)]
  }
  const name = withoutGroups(alternative)
    .replaceAll(/^(\*\*\/)+/g, '')
    .replaceAll(/(\/\*\*)+$/g, '')
  return !name || name.includes('/') ? [] : [name]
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

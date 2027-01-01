import type { GivenOption } from '@bemoje/cli/GivenOption'
import type { ICommand } from '@bemoje/cli/ICommand'
import { getCommandOptions } from '@bemoje/cli/getCommandOptions'
import { givenArgumentsOf } from '@bemoje/cli/givenArgumentsOf'
import { isAbsoluteGlob } from './util/isAbsoluteGlob'
import picomatch from 'picomatch'
import { readGlob } from './util/readGlob'
import { splitNegation } from './util/splitNegation'
import upath from 'upath'

// The `|` between alternatives, as the search of before split them
const ALTERNATIVE_SEPARATOR = /\|(?![^()]*\))/

// A glob that is of no file, which one that found nothing becomes
const OF_NOTHING = '!**'

/**
 * The literals and options of a search of before as those of now, which find the same files. A word with no option and
 * a value of `--filepath` stays a literal where it has no wildcard, and is a glob where it has one, one of
 * `--basename` is a glob of the name, and `--text` is `--content-regex`. Without literals kept, as in a default of an
 * option, each is a glob.
 */
export function movedSearchGiven(
  given: readonly GivenOption[],
  { search, isKeptAsLiteral }: { search: ICommand; isKeptAsLiteral: boolean }
): GivenOption[] {
  const optionOf = (name: string) => {
    return getCommandOptions(search).find((option) => {
      return option.name === name
    })!
  }
  const literals: string[] = []
  const globs: string[] = []
  const others = given.flatMap((entry): GivenOption[] => {
    const { option, values } = entry
    if (option.isArgument || option.name === 'filepath') {
      for (const value of values) {
        const literal = isKeptAsLiteral ? literalOf(value) : undefined
        if (literal === undefined) {
          globs.push(...globsOf(value, globsOfPath))
        } else {
          literals.push(literal)
        }
      }
      return []
    }
    if (option.name === 'basename') {
      globs.push(
        ...values.flatMap((value) => {
          return globsOf(value, globsOfName)
        })
      )
      return []
    }
    return option.name === 'text' ? [{ ...entry, option: optionOf('contentRegex') }] : [entry]
  })
  const ofGlobs = globs.length
    ? [{ option: optionOf('glob'), rawName: '--glob', isNegated: false, values: globs }]
    : []
  return [...givenArgumentsOf(search, literals), ...others, ...ofGlobs]
}

// None where it was no plain text alone
function literalOf(written: string): string | undefined {
  const { pattern, isNegated } = splitNegation(written)
  const [alternative, ...others] = alternativesOf(pattern)
  const isPlain = alternative !== undefined && !others.length && !picomatch.scan(alternative).isGlob
  return isPlain ? `${isNegated ? '!' : ''}${alternative}` : undefined
}

// One glob of the alternatives, none of a value without any
function globsOf(written: string, movedAlternative: (alternative: string) => string[]): string[] {
  const { pattern, isNegated } = splitNegation(written)
  const alternatives = alternativesOf(pattern)
  const moved = alternatives.flatMap(movedAlternative)
  if (moved.length) {
    return [`${isNegated ? '!' : ''}${moved.join('|')}`]
  }
  // one that found nothing leaves nothing out, and else finds nothing
  return alternatives.length && !isNegated ? [OF_NOTHING] : []
}

function alternativesOf(pattern: string): string[] {
  return upath.toUnix(pattern).split(ALTERNATIVE_SEPARATOR).filter(Boolean)
}

// A plain one was found anywhere. One with wildcards matched to the end of the
// path, at any depth unless it was absolute
function globsOfPath(alternative: string): string[] {
  if (!picomatch.scan(alternative).isGlob) {
    return globsWith(isAbsoluteGlob(alternative) ? `${escaped(alternative)}*` : anyWith(alternative))
  }
  // none matched a file, or a drive that the part below a directory never has
  const isOfNothing = alternative.endsWith('/') || (readGlob(alternative).isAbsolute && !upath.isAbsolute(alternative))
  return isOfNothing ? [] : [alternative]
}

// Of the name of a file alone, which has no slash
function globsOfName(alternative: string): string[] {
  if (!picomatch.scan(alternative).isGlob) {
    return alternative.includes('/') ? [] : [anyWith(alternative)]
  }
  const name = alternative.replaceAll(/^(\*\*\/)+/g, '').replaceAll(/(\/\*\*)+$/g, '')
  return name.includes('/') ? [] : [name]
}

// A file, or a directory above it
function globsWith(glob: string): string[] {
  return [glob, `${glob}/`]
}

function anyWith(text: string): string {
  return `*${escaped(text)}*`
}

// what a `*` before or after it would make something else of
function escaped(text: string): string {
  return text.replaceAll(/[[(]/g, '[$&]')
}

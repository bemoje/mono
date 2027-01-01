import type { SearchOptions } from '../SearchOptions'
import { alternatives } from '../../../util/alternatives'

// Every regex of the content has it: `^` and `$` are the ends of a line
const LINE_FLAG = 'm'

// They make a regex go on from where it last matched: of no use when a file
// only has to match
const STATEFUL_FLAGS = /[gy]/g

// Before a term: an odd number of them leaves out the files that have it
const NEGATIONS = /^!+/

// `/regex/flags` as in JavaScript, with something between the slashes. It may
// start `\/`, which Git Bash leaves as it is: it makes a path of a word that
// starts with `/`
const REGEX_LITERAL = /^\\?\/(.+)\/([a-z]*)$/s

const ESCAPED_OR_SLASH = /\\.|\//gs

// Git Bash makes a path only of a word with one of these
const SLASH = /[\\/]/

// It may make one of what follows one of these, also of the slash before the
// flags, as in \/a=/i, or a list of paths of the word, as of \d:.
const PATH_START = /[=":]/

// But none of a word that has one of these
const NO_PATH = /[`'*?[\]]/

// Matches nothing, anywhere
const EMPTY_GROUP = '(?:)'

// What makes a pattern more than plain text. Not the `|` of alternatives
const REGEX_OPERATOR = /[\\^$.*+?()[\]{}]/

/** A term of the content of a file, as the regex that finds it. Two that are the same regex are the same term. */
export type ContentTerm = {
  regex: RegExp
  /** of a regex that is plain text: the texts that it finds, by which what a search knows is reused */
  alternatives?: string[]
  /** a file that has it is left out */
  isNegated?: boolean
  /** where its first match is in a file is told */
  isPlaced?: boolean
}

/**
 * The terms of the content that the options ask for, one a regex. One is written plain (`^export`), which matches
 * the case, or as in JavaScript with its flags (`/^export/i`, or `\/^export/i`). The anchors of each are the ends of
 * a line, and none goes on from where it last matched. One with `!` before it is negated, and `\!` is a `!`. One that
 * is plain text without an alternative (`|`) is left out. With line numbers, the first that is not negated is placed.
 * Throws for a regex that is none: check them first.
 */
export function contentTermsOf(options: SearchOptions): ContentTerm[] {
  const terms = (options.contentRegex ?? []).flatMap((written) => {
    const unnegated = written.replace(NEGATIONS, '')
    const isNegated = (written.length - unnegated.length) % 2 === 1
    return termsOf(unnegated).map((term) => {
      return isNegated ? { ...term, isNegated } : term
    })
  })
  return options.lineNumbers ? placeFirst(terms) : terms
}

// A negated one is in none of the files that match
function placeFirst(terms: readonly ContentTerm[]): ContentTerm[] {
  const first = terms.find(({ isNegated }) => {
    return !isNegated
  })
  return terms.map((term) => {
    return term === first ? { ...term, isPlaced: true } : term
  })
}

/** The term whose matches a search of the terms tells the places of, if it tells any. */
export function placedTermOf(terms: readonly ContentTerm[]): ContentTerm | undefined {
  return terms.find(({ isPlaced }) => {
    return isPlaced
  })
}

// One, or none for plain text without an alternative
function termsOf(written: string): ContentTerm[] {
  const { pattern, flags } = readRegex(written)
  if (REGEX_OPERATOR.test(pattern)) {
    return [{ regex: new RegExp(pattern, flags) }]
  }
  const texts = alternatives(pattern)
  return texts.length ? [{ regex: new RegExp(texts.join('|'), flags), alternatives: texts }] : []
}

/** Throws for regexes of the content of which one is none, and says what the engine says of it. */
export function assertRegexes(contentRegex: string[]): void {
  // the cast holds: of the options, the terms are made of the regexes alone
  const problem = regexProblem({ contentRegex } as SearchOptions)
  if (problem) {
    throw new Error(problem)
  }
}

/** What is wrong with the first regex of the content that is none, as the engine says it. */
export function regexProblem(options: SearchOptions): string | undefined {
  try {
    contentTermsOf(options)
    return undefined
  } catch (error) {
    return String(error)
  }
}

/**
 * The term written anew so that Git Bash makes no path of it: with a backslash before each slash, but for the one before
 * the flags. It finds the same.
 */
export function termForGitBash(written: string): string {
  if (!SLASH.test(written)) {
    return written
  }
  const [negations = ''] = NEGATIONS.exec(written) ?? []
  const unnegated = written.slice(negations.length)
  const [, pattern, flags] = REGEX_LITERAL.exec(unnegated) ?? []
  const escaped = withoutPathStart(escapeEachSlash(pattern ?? unnegated))
  if (pattern) {
    return `${negations}\\/${escaped}/${flags}`
  }
  // Else //x would be read as a backslash between slashes, and a flag
  return `${negations}${REGEX_LITERAL.test(escaped) ? `[/]${escaped.slice(2)}` : escaped}`
}

// An alternative of nothing is left out of plain text only, which one with a
// backslash is not
function escapeEachSlash(pattern: string): string {
  const texts = REGEX_OPERATOR.test(pattern) ? [] : alternatives(pattern)
  return (texts.join('|') || pattern).replaceAll(ESCAPED_OR_SLASH, (found) => {
    return found === '/' ? '\\/' : found
  })
}

function withoutPathStart(pattern: string): string {
  return PATH_START.test(pattern) && !NO_PATH.test(pattern) ? `${EMPTY_GROUP}${pattern}` : pattern
}

function readRegex(written: string): { pattern: string; flags: string } {
  const [, pattern = written, writtenFlags = ''] = REGEX_LITERAL.exec(written) ?? []
  const flags = new Set(`${writtenFlags.replaceAll(STATEFUL_FLAGS, '')}${LINE_FLAG}`)
  return { pattern, flags: [...flags].join('') }
}

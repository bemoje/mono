import type { SearchOptions } from '../SearchOptions'
import { alternatives } from '../../../util/alternatives'

/** The flag that every regex of the content has: `^` and `$` are the ends of a line. */
const LINE_FLAG = 'm'

/** The flags that make a regex go on from where it last matched (`lastIndex`): of no use when a file only has to match. */
const STATEFUL_FLAGS = /[gy]/g

/**
 * A regex written as in JavaScript, `/regex/flags`, with something between the slashes. It may start `\/`, which Git
 * Bash leaves as it is: it turns a word that starts with `/` into a path.
 */
const REGEX_LITERAL = /^\\?\/(.+)\/([a-z]*)$/s

/** What makes a pattern more than plain text, beside the `|` between its alternatives. */
const REGEX_OPERATOR = /[\\^$.*+?()[\]{}]/

/** A term of the content of a file, as the regex that finds it. Two that are the same regex are the same term. */
export type ContentTerm = {
  regex: RegExp
  /** of a regex that is plain text: the texts that it finds, of which what a search knows is reused (`narrows`) */
  alternatives?: string[]
}

/**
 * The terms of the content that the options ask for: the regexes of `text`. One is written plain (`^export`), which
 * matches the case, or as in JavaScript with its flags (`/^export/i`, or `\/^export/i`). Each has the flag `m`, and
 * not `g` or `y`. One that is plain text without an alternative (`|`) is left out. Throws for a regex that is none: ask `regexProblem`
 * first.
 */
export function contentTermsOf(options: SearchOptions): ContentTerm[] {
  return (options.text ?? []).flatMap((written) => {
    const { pattern, flags } = readRegex(written)
    if (REGEX_OPERATOR.test(pattern)) {
      return [{ regex: new RegExp(pattern, flags) }]
    }
    const texts = alternatives(pattern)
    return texts.length ? [{ regex: new RegExp(texts.join('|'), flags), alternatives: texts }] : []
  })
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

/** The pattern and the flags of a regex as it is written: plain, or as in JavaScript. */
function readRegex(written: string): { pattern: string; flags: string } {
  const [, pattern = written, writtenFlags = ''] = REGEX_LITERAL.exec(written) ?? []
  const flags = new Set(`${writtenFlags.replaceAll(STATEFUL_FLAGS, '')}${LINE_FLAG}`)
  return { pattern, flags: [...flags].join('') }
}

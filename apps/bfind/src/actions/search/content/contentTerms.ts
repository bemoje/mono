import type { SearchOptions } from '../SearchOptions'
import { alternatives } from '../../../util/alternatives'

/** The flags of every regex of the content: `^` and `$` are the ends of a line. */
const FLAGS = 'm'

const IGNORE_CASE = 'i'

/** What makes a pattern more than plain text, beside the `|` between its alternatives. */
const REGEX_OPERATOR = /[\\^$.*+?()[\]{}]/

/** A term of the content of a file, as the regex that finds it. Two that are the same regex are the same term. */
export type ContentTerm = {
  regex: RegExp
  /** of a regex that is plain text: the texts that it finds, of which what a search knows is reused (`narrows`) */
  alternatives?: string[]
}

/**
 * The terms of the content that the options ask for: the regexes of `file`, which ignore the case unless
 * `caseSensitive`. One that is plain text without an alternative (`|`) is left out. Throws for a regex that is none:
 * ask `regexProblem` first.
 */
export function contentTermsOf(options: SearchOptions): ContentTerm[] {
  const flags = options.caseSensitive ? FLAGS : `${IGNORE_CASE}${FLAGS}`
  return (options.file ?? []).flatMap((pattern) => {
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

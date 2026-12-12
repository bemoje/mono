import type { SearchOptions } from '../SearchOptions'
import { alternatives } from '../../../util/alternatives'
import { escapeRegExp } from 'es-toolkit/string/escapeRegExp'

/** The flags of every regex of the content: the case is ignored, and `^` and `$` are the ends of a line. */
const FLAGS = 'im'

/** A term of the content of a file, as the regex that finds it. Two with the same source are the same term. */
export type ContentTerm = {
  regex: RegExp
  /** of a term that is not written as a regex (`file`): the texts that it finds, in any case */
  alternatives?: string[]
}

/**
 * The terms of the content that the options ask for: those of `file`, each found when one of its alternatives is
 * (`class|abstract`), and the regexes of `regex`. Throws for a regex that is none: ask `regexProblem` first.
 */
export function contentTermsOf(options: SearchOptions): ContentTerm[] {
  const written = (options.file ?? []).map(alternatives).filter((texts) => {
    return texts.length
  })
  const regexes = (options.regex ?? []).map((pattern) => {
    return { regex: new RegExp(pattern, FLAGS) }
  })
  return [...written.map(termOfTexts), ...regexes]
}

/** What is wrong with the first regex of the content that is none, as the engine says it. */
export function regexProblem(options: SearchOptions): string | undefined {
  for (const pattern of options.regex ?? []) {
    try {
      new RegExp(pattern, FLAGS)
    } catch (error) {
      return String(error)
    }
  }
  return undefined
}

function termOfTexts(texts: string[]): ContentTerm {
  return { regex: new RegExp(texts.map(escapeRegExp).join('|'), FLAGS), alternatives: texts }
}

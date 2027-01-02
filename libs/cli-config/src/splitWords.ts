import { WORD } from './internal/presets/WORD'

const STARTS_WITH_QUOTE = /^["']/

/**
 * Cut a line into words at whitespace, such as the line of a preset or a command line that is typed in a prompt.
 *
 * ```ts
 * splitWords(`--text 'two words' --ext md`) // ['--text', 'two words', '--ext', 'md']
 * ```
 *
 * A word that starts with a quote ends at the next quote of that kind with whitespace or the end of the line after it,
 * and the two quotes are left out. Everywhere else a quote is a character like any other. So is a backslash, which
 * makes Windows paths safe to write.
 *
 * @throws When a word starts with a quote that is not closed.
 */
export function splitWords(line: string): string[] {
  return Array.from(line.matchAll(WORD), ([word, quote, quoted]) => {
    if (quote) {
      return quoted
    }
    if (STARTS_WITH_QUOTE.test(word)) {
      throw new Error(`The quote that starts ${word} is not closed.`)
    }
    return word
  })
}

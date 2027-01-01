import { WORD } from './internal/presets/WORD'

const STARTS_WITH_QUOTE = /^["']/

/**
 * The words of a line, cut at whitespace: of a preset, or of what is typed. A word that starts with a quote runs to the
 * next same quote before whitespace or the end, and has all between them as it is. A quote elsewhere and a backslash
 * are characters as any other. Throws for a word whose quote nothing closes.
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

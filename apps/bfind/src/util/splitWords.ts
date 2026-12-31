// A word in quotes, which the next same quote before whitespace or the end
// closes, or else one up to whitespace
const WORD = /(["'])([\s\S]*?)\1(?!\S)|\S+/g
const STARTS_WITH_QUOTE = /^["']/

/** The words of a line as they are written in it: one in quotes has them. */
export function writtenWordsOf(line: string): string[] {
  return line.match(WORD) ?? []
}

/**
 * The words of a line, cut at whitespace: of a preset, of what is typed in the prompt. A word that starts with a quote
 * runs to the next same quote before whitespace or the end, and has all between them as it is. A quote elsewhere and a
 * backslash are characters as any other. Throws for a word whose quote nothing closes.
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

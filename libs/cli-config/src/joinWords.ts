import type { splitWords } from './splitWords'

// a word with whitespace, an empty word, and a word that starts with a quote
const NEEDS_QUOTES = /\s|^$|^["']/

/**
 * Join words into one line that `splitWords` cuts into the same words again. Use it to save a command line as text.
 *
 * ```ts
 * joinWords(['--text', 'two words']) // --text 'two words'
 * ```
 *
 * Only a word that needs quotes gets them: one with whitespace, an empty one, or one that starts with a quote.
 *
 * @throws When a word needs quotes but has both kinds of quote before whitespace, because each would end the word
 * there.
 */
export function joinWords(words: readonly string[]): string {
  return words.map(writtenWord).join(' ')
}

function writtenWord(word: string): string {
  if (!NEEDS_QUOTES.test(word)) {
    return word
  }
  // a quote before whitespace would end the word there
  const quote = [`'`, `"`].find((candidate) => {
    return !new RegExp(`${candidate}\\s`).test(word)
  })
  if (!quote) {
    throw new Error(`No line can hold this word, which has both ' and " before whitespace: ${word}`)
  }
  return `${quote}${word}${quote}`
}

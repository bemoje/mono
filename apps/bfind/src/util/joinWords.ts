// With whitespace, empty, or starting as a word in quotes does
const NEEDS_QUOTES = /\s|^$|^["']/

/**
 * The words as one line, which is cut into the same words again: a word is in quotes where it has to be. Throws for a
 * word that neither quote can hold.
 */
export function joinWords(words: readonly string[]): string {
  return words.map(writtenWord).join(' ')
}

function writtenWord(word: string): string {
  if (!NEEDS_QUOTES.test(word)) {
    return word
  }
  // A quote before whitespace would close the word there
  const quote = [`'`, `"`].find((candidate) => {
    return !new RegExp(`${candidate}\\s`).test(word)
  })
  if (!quote) {
    throw new Error(`No line can hold this word, which has both ' and " before whitespace: ${word}`)
  }
  return `${quote}${word}${quote}`
}

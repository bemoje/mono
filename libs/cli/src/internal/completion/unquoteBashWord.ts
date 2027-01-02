/**
 * Removes the quotes and the backslashes from a word, as bash does when it reads one. The last quote may be open still.
 */
export function unquoteBashWord(word: string): string {
  return word.replaceAll(
    /'([^']*)'?|"((?:\\[\s\S]|[^"\\])*)"?|\\([\s\S])?/g,
    (_quoted, single?: string, double?: string, escaped?: string) => {
      return single ?? double?.replaceAll(/\\([$`"\\\n])/g, '$1') ?? escaped ?? ''
    }
  )
}

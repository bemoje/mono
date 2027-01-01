/** The word as bash reads it: without its quotes and backslashes, also one whose quote is not closed yet */
export function unquoteBashWord(word: string): string {
  return word.replaceAll(
    /'([^']*)'?|"((?:\\[\s\S]|[^"\\])*)"?|\\([\s\S])?/g,
    (_quoted, single?: string, double?: string, escaped?: string) => {
      return single ?? double?.replaceAll(/\\([$`"\\\n])/g, '$1') ?? escaped ?? ''
    }
  )
}

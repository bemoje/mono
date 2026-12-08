/** The alternatives of a search term, split on `|`: the term is found when any of them is. */
export function alternatives(term: string): string[] {
  return term.split('|').filter(Boolean)
}

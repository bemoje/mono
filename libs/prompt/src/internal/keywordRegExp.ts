import { escapeRegExp } from 'es-toolkit/string'

/**
 * A regular expression of a keyword that matches a word that is the keyword (`'exact'`), that starts with it
 * (`'start'`), or that has it anywhere (`'anywhere'`). A keyword that is not a valid regular expression is taken
 * literally.
 */
export function keywordRegExp(
  keyword: string,
  where: 'exact' | 'start' | 'anywhere',
  { isCaseSensitive, isRegExp }: { isCaseSensitive: boolean; isRegExp: boolean }
): RegExp {
  const of = (source: string) => {
    return new RegExp(
      `${where === 'anywhere' ? '' : '^'}${source}${where === 'exact' ? '$' : ''}`,
      isCaseSensitive ? '' : 'i'
    )
  }
  if (isRegExp) {
    try {
      return of(keyword)
    } catch {
      // taken literally below
    }
  }
  return of(escapeRegExp(keyword))
}

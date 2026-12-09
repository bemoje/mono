import colors from 'ansi-colors'
import { escapeRegExp } from 'es-toolkit/string/escapeRegExp'

/**
 * The path with what the keywords match of it in red, as it is written in the path. All in one pass, so that a keyword
 * does not match in the color codes of another.
 */
export function colorMatchingParts(filepath: string, keywords: string[]): string {
  const terms = keywords.filter(Boolean).sort((a, b) => b.length - a.length)
  return terms.length
    ? filepath.replaceAll(new RegExp(terms.map(escapeRegExp).join('|'), 'gi'), (match) => colors.red(match))
    : filepath
}

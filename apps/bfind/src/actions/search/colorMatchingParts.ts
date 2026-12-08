import colors from 'ansi-colors'
import { escapeRegExp } from 'es-toolkit'

export function colorMatchingParts(filepath: string, keywords: string[]): string {
  return keywords.reduce((fpath: string, keyword: string) => {
    return fpath.replaceAll(new RegExp(escapeRegExp(keyword), 'gi'), colors.red(keyword))
  }, filepath)
}

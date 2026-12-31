import repo from '../../../../../repo.config.ts'
import { escapeRegExp } from 'es-toolkit/string/escapeRegExp'

/**
 * Checks if a file path has any of the given extname prefixes, the part before the extension as in `.test.`, by default
 * any of those the repo config declares.
 */
export function hasExtnamePrefix(
  tsFilepath: string,
  prefixes: string | readonly string[] = Object.values(repo.extnamePrefixes).flat()
): boolean {
  return new RegExp(`[.](${[prefixes].flat().map(escapeRegExp).join('|')})[.][^/\\\\]+$`).test(tsFilepath)
}

import repo from '../../../../../repo.config.ts'
import { escapeRegExp } from 'es-toolkit/string/escapeRegExp'

/**
 * Checks if a file path has any of the given extname prefixes (`x.test.ts`), by default any of `extnamePrefixes` of
 * repo.config.ts.
 */
export function hasExtnamePrefix(
  tsFilepath: string,
  prefixes: string | readonly string[] = Object.values(repo.extnamePrefixes).flat()
) {
  return new RegExp(`[.](${[prefixes].flat().map(escapeRegExp).join('|')})[.][^/\\\\]+$`).test(tsFilepath)
}

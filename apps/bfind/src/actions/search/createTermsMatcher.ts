import type { Config } from '../../config'
import { alternatives } from '../../util/alternatives'

/** Whether a path has every term, a term when it has one of its alternatives (`.ts|.mjs`). */
export function createTermsMatcher(config: Config, terms: string[]): (fspath: string) => boolean {
  const cased = (s: string) => (config.caseInsensitive ? s.toLowerCase() : s)
  const casedTerms = terms.map((term) => alternatives(cased(term))).filter((alts) => alts.length)
  return (fspath) => {
    const casedPath = cased(fspath)
    return casedTerms.every((alts) => alts.some((alt) => casedPath.includes(alt)))
  }
}

import type { Config } from '../../config'
import { alternatives } from '../../util/alternatives'

export function lookupFilepaths(
  config: Config,
  keywords: string[],
  indices: Set<number>[],
  PATHS: string[],
  include: (index: number) => boolean = () => true
): string[] {
  const isInsensitive = config.caseInsensitive
  const cased = (s: string) => (isInsensitive ? s.toLowerCase() : s)
  // Each keyword is found when one of its alternatives is (`.ts|.mjs`)
  const casedKeywords = keywords.map((kw) => alternatives(cased(kw))).filter((alts) => alts.length)
  const filepaths: string[] = []
  for (const i of new Set(indices.flatMap((set) => [...set]))) {
    if (!include(i)) {
      continue
    }
    const filepath = PATHS[i]
    const casedFilepath = cased(filepath)
    if (casedKeywords.every((alts) => alts.some((alt) => casedFilepath.includes(alt)))) {
      filepaths.push(filepath)
    }
  }
  return filepaths
}

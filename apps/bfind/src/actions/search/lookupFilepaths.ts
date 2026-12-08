import type { Config } from '../../config'

export function lookupFilepaths(
  config: Config,
  keywords: string[],
  indices: Set<number>[],
  PATHS: string[],
  include: (index: number) => boolean = () => true
): string[] {
  const isInsensitive = config.caseInsensitive
  const cased = (s: string) => (isInsensitive ? s.toLowerCase() : s)
  const casedKeywords = keywords.map(cased)
  const filepaths: string[] = []
  for (const i of new Set(indices.flatMap((set) => [...set]))) {
    if (!include(i)) {
      continue
    }
    const filepath = PATHS[i]
    const casedFilepath = cased(filepath)
    if (casedKeywords.every((kw) => casedFilepath.includes(kw))) {
      filepaths.push(filepath)
    }
  }
  return filepaths
}

import type { Config } from '../../config'
import { createTermsMatcher } from './createTermsMatcher'

export function lookupFilepaths(
  config: Config,
  keywords: string[],
  indices: Set<number>[],
  PATHS: string[],
  include: (index: number) => boolean = () => true
): string[] {
  const matches = createTermsMatcher(config, keywords)
  const filepaths: string[] = []
  for (const i of new Set(indices.flatMap((set) => [...set]))) {
    if (!include(i)) {
      continue
    }
    if (matches(PATHS[i])) {
      filepaths.push(PATHS[i])
    }
  }
  return filepaths
}

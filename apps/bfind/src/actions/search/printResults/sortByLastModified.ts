import type { Config } from '../../../config'
import fs from 'fs-extra'

export async function sortByLastModified(config: Config, filepaths: string[]): Promise<[fs.Stats, string][]> {
  const stats: [fs.Stats, string][] = []
  for (const fspath of filepaths) {
    try {
      stats.push([await fs.stat(fspath), fspath])
    } catch {
      continue
    }
  }
  stats.sort((a, b) => a[0].mtimeMs - b[0].mtimeMs)
  return stats.slice(stats.length - config.maxResults)
}

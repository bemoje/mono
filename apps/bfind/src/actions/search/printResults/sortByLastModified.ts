import type { Config } from '../../../config'
import fs from 'fs-extra'
import { limitAsync } from 'es-toolkit'

/** The most recently modified last, and only the last `maxResults` of them (all, when it is zero). */
export async function sortByLastModified(config: Config, filepaths: string[]): Promise<[fs.Stats, string][]> {
  const statOf = limitAsync(async (fspath: string) => {
    return await fs.stat(fspath).catch(() => {})
  }, 100)
  const allStats = await Promise.all(filepaths.map(statOf))
  const stats = filepaths
    .map((fspath, i) => [allStats[i], fspath] as const)
    .filter((entry): entry is [fs.Stats, string] => !!entry[0])
    .sort((a, b) => a[0].mtimeMs - b[0].mtimeMs)
  return config.maxResults ? stats.slice(-config.maxResults) : stats
}

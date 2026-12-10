import type { BuildIndexStats } from './BuildIndexStats'
import { FILE_LIST_FILENAME } from '../../constants'
import { bytesToMegabytes } from '@bemoje/number/bytesToMegabytes'
import fs from 'fs-extra'
import { round } from 'es-toolkit/math/round'
import upath from 'upath'

/**
 * Prints what a build of the index did: how many files it indexed, how large the index is and how long it took.
 * Before those, when they were counted, how many files there are of each extension and of each file type
 * (`countFileTypes`), the most first. With `json`, as JSON.
 */
export async function printStats(
  t0: number,
  stats: BuildIndexStats,
  indexDirpath: string,
  fileTypes?: Record<string, number>,
  json?: boolean
): Promise<void> {
  const mostFirst = (count: Record<string, number>) => {
    return Object.fromEntries(Object.entries(count).sort((a, b) => b[1] - a[1]))
  }
  const printed = {
    ...(stats.fileExtensions && { fileExtensions: mostFirst(stats.fileExtensions) }),
    ...(fileTypes && { fileTypes: mostFirst(fileTypes) }),
    filesIndexed: stats.filesIndexed,
    indexSizeMB: round(bytesToMegabytes((await fs.stat(upath.join(indexDirpath, FILE_LIST_FILENAME))).size), 1),
    completedInSeconds: round((Date.now() - t0) / 1000),
  }
  console.log(json ? JSON.stringify(printed, null, 2) : printed)
}

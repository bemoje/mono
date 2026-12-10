import type { BuildIndexStats } from './BuildIndexStats'
import { FILE_LIST_FILENAME } from '../../constants'
import { bytesToMegabytes } from '@bemoje/number/bytesToMegabytes'
import fs from 'fs-extra'
import { round } from 'es-toolkit/math/round'
import upath from 'upath'

/**
 * Prints what a build of the index did: how many files it indexed, how large the index is, how long it took, and how
 * many files there are of each extension and of each file type (`countFileTypes`), the most first. As JSON, so that
 * the names of both are written the same way.
 */
export async function printStats(
  t0: number,
  stats: BuildIndexStats,
  indexDirpath: string,
  fileTypes: Record<string, number>
): Promise<void> {
  const { fileExtensions, ...counts } = stats
  const mostFirst = (count: Record<string, number>) => {
    return Object.fromEntries(Object.entries(count).sort((a, b) => b[1] - a[1]))
  }
  const printed = {
    ...counts,
    indexSizeMB: round(bytesToMegabytes((await fs.stat(upath.join(indexDirpath, FILE_LIST_FILENAME))).size), 1),
    completedInSeconds: round((Date.now() - t0) / 1000),
    fileExtensions: mostFirst(fileExtensions),
    fileTypes: mostFirst(fileTypes),
  }
  console.log(JSON.stringify(printed, null, 2))
}

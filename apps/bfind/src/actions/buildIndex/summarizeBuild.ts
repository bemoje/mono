import { FILE_LIST_FILENAME } from '../../constants'
import type { IndexBuild } from './IndexBuild'
import { bytesToMegabytes } from '@bemoje/number/bytesToMegabytes'
import fs from 'node:fs'
import { round } from 'es-toolkit/math/round'
import upath from 'upath'
import { sort } from '@bemoje/iter/sort'

/**
 * What a build of the index did: how many files it indexed, how large the index is and how long it took. Before
 * those, when the build counted them, how many files there are of each extension, the most first.
 */
export async function summarizeBuild(
  build: IndexBuild,
  indexDirpath: string,
  startedAt: number
): Promise<Record<string, unknown>> {
  const { size } = await fs.promises.stat(upath.join(indexDirpath, FILE_LIST_FILENAME))
  return {
    ...(build.fileExtensions && { fileExtensions: mostFirst(build.fileExtensions) }),
    filesIndexed: build.fspaths.length,
    indexSizeMB: round(bytesToMegabytes(size), 1),
    completedInSeconds: round((Date.now() - startedAt) / 1000),
  }
}

function mostFirst(counts: Readonly<Record<string, number>>): Record<string, number> {
  return sort(counts, (a, b) => {
    return b - a
  })
}

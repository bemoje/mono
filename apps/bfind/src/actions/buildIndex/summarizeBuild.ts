import { FILE_LIST_FILENAME } from '../../constants'
import type { IndexBuild } from './IndexBuild'
import { bytesToMegabytes } from '@bemoje/number/bytesToMegabytes'
import { countFileTypes } from './countFileTypes'
import fs from 'fs-extra'
import { round } from 'es-toolkit/math/round'
import upath from 'upath'

/**
 * What a build of the index did: how many files it indexed, how large the index is and how long it took. Before
 * those, when the build counted them, how many files there are of each extension and of each file type
 * (`countFileTypes`), the most first.
 */
export async function summarizeBuild(
  build: IndexBuild,
  indexDirpath: string,
  startedAt: number
): Promise<Record<string, unknown>> {
  const { size } = await fs.stat(upath.join(indexDirpath, FILE_LIST_FILENAME))
  const fileTypes = build.fileExtensions && countFileTypes(build.config, build.fspaths)
  return {
    ...(build.fileExtensions && { fileExtensions: mostFirst(build.fileExtensions) }),
    ...(fileTypes && { fileTypes: mostFirst(fileTypes) }),
    filesIndexed: build.fspaths.length,
    indexSizeMB: round(bytesToMegabytes(size), 1),
    completedInSeconds: round((Date.now() - startedAt) / 1000),
  }
}

function mostFirst(counts: Record<string, number>): Record<string, number> {
  return Object.fromEntries(
    Object.entries(counts).sort((a, b) => {
      return b[1] - a[1]
    })
  )
}

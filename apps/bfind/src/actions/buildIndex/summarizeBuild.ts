import { FILE_LIST_FILENAME } from '../../constants'
import type { IndexBuild } from './IndexBuild'
import { bytesToMegabytes } from '@bemoje/number/bytesToMegabytes'
import fs from 'node:fs'
import { round } from 'es-toolkit/math/round'
import upath from 'upath'

/**
 * Gives what a build of the index did: how many files it indexed, how large the index is and how long it took.
 *
 * When the build counted the files of each extension, those counts come first. The extension with the most files is
 * first, and extensions with the same count are in alphabetical order.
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
  const entries = Object.entries(counts).sort(([one, a], [other, b]) => {
    // the walk finds the files in an order that is not the same twice
    return b - a || (one < other ? -1 : 1)
  })
  return Object.fromEntries(entries)
}

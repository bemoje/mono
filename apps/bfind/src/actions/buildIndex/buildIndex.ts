import type { BuildIndexStats } from './BuildIndexStats'
import { acquireIndexLock } from '../../indexStore/acquireIndexLock'
import { configFile } from '../../config'
import { createPathFilter } from './createPathFilter'
import fs from 'fs-extra'
import { globSync } from 'glob'
import { isWindows } from '@bemoje/os/isWindows'
import { limitAsync } from 'es-toolkit/promise/limitAsync'
import { partition } from 'es-toolkit/array/partition'
import { printStats } from './printStats'
import { saveIndex } from './saveIndex'
import upath from 'upath'
import { walkDirectory } from './walkDirectory'

export async function buildIndex(): Promise<void> {
  const config = configFile.load()
  const release = acquireIndexLock()
  if (!release) {
    throw new Error('The index is being built already, as a search does in the background. Try again in a moment.')
  }
  try {
    // data
    const t0 = Date.now()
    const FILEPATHS: string[] = []
    const filter = createPathFilter(config)
    const stats: BuildIndexStats = {
      filesIndexed: 0,
      fileTypes: {},
    }

    const rootdirs = resolveRootdirs(config.rootdirs)

    // walk filesystem with concurrency limit
    const walk = limitAsync((fpath: string) => walkDirectory(config, fpath, filter, stats, FILEPATHS), 3)
    await Promise.all(rootdirs.map(walk))

    // write to disk
    const dirpath = await saveIndex(config, t0, FILEPATHS)

    // print stats
    await printStats(t0, stats, dirpath)
  } finally {
    release()
  }
}

/** The directories of `rootdirs`, each a path or else a glob, without those inside another of them. */
function resolveRootdirs(rootdirs: string[]): string[] {
  // A path that exists is taken as written: its name may hold what a glob reads as syntax, as `[1]`
  const [paths, globs] = partition(rootdirs, (p) => fs.existsSync(p))
  const dirpaths = globs.length
    ? [
        ...paths,
        ...globSync(
          globs.map((glob) => `${glob}/`),
          { dot: true, windowsPathsNoEscape: isWindows() }
        ),
      ]
    : paths
  // As written on disk, with forward slashes: `c:/x`, `C:\x\` and `C:/X` are one root on Windows
  const unique = [...new Set(dirpaths.map((p) => upath.toUnix(fs.realpathSync.native(p))))]
  return unique.filter((p) => !unique.some((q) => p !== q && p.startsWith(q.endsWith('/') ? q : `${q}/`))).sort()
}

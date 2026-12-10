import type { BuildIndexStats } from './BuildIndexStats'
import { acquireIndexLock } from '../../indexStore/acquireIndexLock'
import { configFile } from '../../config'
import { countFileTypes } from './countFileTypes'
import { createPathFilter } from './createPathFilter'
import { limitAsync } from 'es-toolkit/promise/limitAsync'
import { printStats } from './printStats'
import { resolveDirpathGlobs } from '@bemoje/fs/resolveDirpathGlobs'
import { saveIndex } from './saveIndex'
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
      fileExtensions: {},
    }

    const rootdirs = resolveDirpathGlobs(config.rootdirs)

    // walk filesystem with concurrency limit
    const walk = limitAsync((fpath: string) => walkDirectory(config, fpath, filter, stats, FILEPATHS), 3)
    await Promise.all(rootdirs.map(walk))

    // write to disk
    const dirpath = await saveIndex(config, t0, FILEPATHS)

    // print stats
    await printStats(t0, stats, dirpath, countFileTypes(config, FILEPATHS))
  } finally {
    release()
  }
}

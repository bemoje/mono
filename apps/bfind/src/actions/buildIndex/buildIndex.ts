import type { BuildIndexStats } from './BuildIndexStats'
import { acquireIndexLock } from '../../indexStore/acquireIndexLock'
import { addFilesOfPATH } from './addFilesOfPATH'
import { configFile } from '../../config'
import { countFileTypes } from './countFileTypes'
import { createPathFilter } from './createPathFilter'
import { limitAsync } from 'es-toolkit/promise/limitAsync'
import { printStats } from './printStats'
import { resolveDirpathGlobs } from '@bemoje/fs/resolveDirpathGlobs'
import { saveIndex } from './saveIndex'
import { walkDirectory } from './walkDirectory'

/**
 * Builds the index anew: walks the directories of the config, saves the paths found and prints what it did. With
 * `counts`, also how many files there are of each extension and of each file type, which takes longer. With `json`,
 * what it did is printed as JSON, and nothing else to stdout: how far it is goes to stderr.
 */
export async function buildIndex(opts: { counts?: boolean; json?: boolean } = {}): Promise<void> {
  const config = configFile.load()
  const release = acquireIndexLock()
  if (!release) {
    throw new Error('The index is being built already, as a search does in the background. Try again in a moment.')
  }
  try {
    // data
    const t0 = Date.now()
    const FILEPATHS: string[] = []
    const log = opts.json ? console.error : console.log
    const filter = createPathFilter(config, log)
    const stats: BuildIndexStats = {
      filesIndexed: 0,
      fileExtensions: opts.counts ? {} : undefined,
    }

    const rootdirs = resolveDirpathGlobs(config.rootdirs)

    // walk filesystem with concurrency limit
    const walk = limitAsync((fpath: string) => walkDirectory(config, fpath, filter, stats, FILEPATHS, log), 3)
    await Promise.all(rootdirs.map(walk))
    if (config.rootdirsIncludePATH) {
      addFilesOfPATH(config, filter, stats, FILEPATHS, log)
    }

    // write to disk
    const dirpath = await saveIndex(config, t0, FILEPATHS)

    // print stats
    const fileTypes = opts.counts ? countFileTypes(config, FILEPATHS) : undefined
    await printStats(t0, stats, dirpath, fileTypes, opts.json)
  } finally {
    release()
  }
}

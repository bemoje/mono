import type { BuildIndexStats } from './BuildIndexStats'
import { TrieMap } from '../../util/TrieMap'
import { configFile } from '../../config'
import { createPathFilter } from './createPathFilter'
import fs from 'fs-extra'
import { limitAsync } from 'es-toolkit'
import { printStats } from './printStats'
import { saveIndex } from './saveIndex'
import { walkDirectory } from './walkDirectory'

export async function buildIndex(): Promise<void> {
  const config = configFile.load()

  // data
  const t0 = Date.now()
  const FILEPATHS: string[] = []
  const DIRS: number[] = []
  const TRIE = new TrieMap<Set<number>>()
  const filter = createPathFilter(config)
  const stats: BuildIndexStats = {
    filesIndexed: 0,
    keywordsIndexed: 0,
    fileRefsIndexed: 0,
    fileTypes: {},
  }

  // search root
  const rootdirs = config.rootdirs.filter((p) => fs.existsSync(p)).sort()

  // walk filesystem with concurrency limit
  const walk = limitAsync((fpath: string) => walkDirectory(config, fpath, filter, stats, FILEPATHS, DIRS, TRIE), 3)
  await Promise.all(rootdirs.map(walk))

  // write to disk
  await saveIndex(config, FILEPATHS, DIRS, TRIE)

  // print stats
  await printStats(t0, stats)
}

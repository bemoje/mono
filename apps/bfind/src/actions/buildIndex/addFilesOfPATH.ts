import type { BuildIndexStats } from './BuildIndexStats'
import type { Config } from '../../config'
import type { PathFilter } from './createPathFilter'
import { dirpathsOfPATH } from './dirpathsOfPATH'
import fs from 'fs-extra'
import upath from 'upath'

/**
 * Adds to `PATHS` the files that are directly in the directories of the PATH environment variable, not those in
 * directories below them, that the filter lets through and that are not in `PATHS` already, as those of a directory
 * that is walked as a root.
 */
export function addFilesOfPATH(
  config: Config,
  filter: PathFilter,
  stats: BuildIndexStats,
  PATHS: string[],
  log: (line: string) => void
): void {
  const indexed = new Set(PATHS)
  for (const dirpath of dirpathsOfPATH().filter(filter.dir)) {
    for (const fspath of filesIn(dirpath, config, log)) {
      if (indexed.has(fspath) || !filter.file(fspath)) {
        continue
      }
      indexed.add(fspath)
      if (stats.fileExtensions) {
        const ext = upath.extname(fspath).toLowerCase()
        stats.fileExtensions[ext] = (stats.fileExtensions[ext] || 0) + 1
      }
      PATHS[stats.filesIndexed++] = fspath
    }
  }
}

/** The paths of what is directly in a directory and is no directory, nor a link to one or to nothing. */
function filesIn(dirpath: string, config: Config, log: (line: string) => void): string[] {
  try {
    const entries = fs.readdirSync(dirpath, { withFileTypes: true })
    return entries
      .filter((entry) => {
        return entry.isSymbolicLink()
          ? fs.statSync(upath.join(dirpath, entry.name), { throwIfNoEntry: false })?.isFile()
          : !entry.isDirectory()
      })
      .map((entry) => upath.join(dirpath, entry.name))
  } catch (error) {
    if (config.printScanErrors) {
      log((error as Error).message)
    }
    return []
  }
}

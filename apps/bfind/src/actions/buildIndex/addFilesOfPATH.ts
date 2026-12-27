import type { IndexBuild } from './IndexBuild'
import { countFileExtension } from './countFileExtension'
import { dirpathsOfPATH } from './dirpathsOfPATH'
import fs from 'fs-extra'
import { isNotThereError } from '../../util/isNotThereError'
import { isUnreadableError } from '../../util/isUnreadableError'
import { leadsToFile } from './leadsToFile'
import { toError } from '@bemoje/object/toError'
import upath from 'upath'

/**
 * Adds to the build the files that are directly in the directories of the PATH environment variable, not those in
 * directories below them, that the filter lets through and that it has not found already, as those of a directory
 * that is walked as a root.
 */
export function addFilesOfPATH(build: IndexBuild): void {
  const { filter, fspaths } = build
  const indexed = new Set(fspaths)
  const dirpaths = dirpathsOfPATH(process.env.PATH, (error) => {
    tellScanError(build, error)
  })
  for (const dirpath of dirpaths.filter(filter.dir)) {
    for (const fspath of filesIn(dirpath, build)) {
      if (indexed.has(fspath) || !filter.file(fspath)) {
        continue
      }
      indexed.add(fspath)
      countFileExtension(build, fspath)
      fspaths.push(fspath)
    }
  }
}

/** The paths of what is directly in a directory and is no directory, nor a link to one or to nothing. */
function filesIn(dirpath: string, build: IndexBuild): string[] {
  try {
    const entries = fs.readdirSync(dirpath, { withFileTypes: true })
    return entries
      .filter((entry) => {
        return entry.isSymbolicLink() ? leadsToFile(upath.join(dirpath, entry.name)) : !entry.isDirectory()
      })
      .map((entry) => {
        return upath.join(dirpath, entry.name)
      })
  } catch (error) {
    const failure = toError(error)
    if (!isNotThereError(failure) && !isUnreadableError(failure)) {
      throw failure
    }
    tellScanError(build, failure)
    return []
  }
}

/** Logs why a directory of the PATH is left out, when the config says so. */
function tellScanError({ config, log }: IndexBuild, error: Error): void {
  if (config.printScanErrors) {
    log(error.message)
  }
}

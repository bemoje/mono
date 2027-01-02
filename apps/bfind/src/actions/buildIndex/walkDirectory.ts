import type { IndexBuild } from './IndexBuild'
import { bytesToMegabytes } from '@bemoje/number/bytesToMegabytes'
import colors from 'ansi-colors'
import { countFileExtension } from './countFileExtension'
import { createLoopDetector } from '@bemoje/fs/createLoopDetector'
import { leadsToFile } from './leadsToFile'
import { round } from 'es-toolkit/math/round'
import { toError } from '@bemoje/fn/toError'
import upath from 'upath'
import walkdir from 'walkdir'

const PROGRESS_EVERY_FILES = 25_000

const ASSUMED_MEMORY_MB = 2000

const MEMORY_ALARM_PERCENT = 85

/**
 * Adds the files in a directory and below it to the build, without the paths that are ignored. A link to a directory or
 * to nothing is not added.
 *
 * The walk goes into no link, into no directory of `walkedApart`, and into no directory that it is in already, as
 * happens where a volume is mounted inside itself. It logs how far it is, and what cannot be read.
 */
export function walkDirectory(
  build: IndexBuild,
  dirpath: string,
  /** The directories that have a walk of their own. */
  walkedApart: ReadonlySet<string> = new Set()
): Promise<void> {
  const { settings, filter, log } = build
  const root = upath.toUnix(dirpath)
  return new Promise((resolve, reject) => {
    const isLoop = createLoopDetector(root)
    const walker = walkdir(root, {
      find_links: true,
      no_return: true,
      return_object: false,
      // it would skip a file with the name and rounded inode of another, as a
      // hard link has
      track_inodes: false,
    })

    walker.on('targetdirectory', isLoop)
    walker.on('path', (found, stat) => {
      try {
        const fspath = upath.toUnix(found)
        if (stat.isDirectory()) {
          if (walkedApart.has(fspath) || !filter.dir(fspath) || isLoop(fspath, stat)) {
            walker.ignore(found)
          }
        } else if (!stat.isSymbolicLink() || leadsToFile(found)) {
          addFile(build, fspath)
        }
      } catch (error) {
        // Thrown by a listener it would end the process, not fail the build
        walker.end()
        reject(toError(error))
      }
    })

    // Always listened to: an 'error' that nothing listens to is thrown, and
    // would end the run. The root directory could not be read, which 'fail' has
    // told already: the other roots go on
    walker.on('error', () => {
      return resolve()
    })
    walker.on('fail', (fspath) => {
      if (settings.printScanErrors) {
        log(`Failed to read path: ${fspath}`)
      }
    })

    walker.on('end', () => {
      resolve()
    })
  })
}

function addFile(build: IndexBuild, fspath: string): void {
  const { filter, log, fspaths } = build
  if (!filter.file(fspath)) {
    return
  }
  countFileExtension(build, fspath)
  const foundBefore = fspaths.length
  fspaths.push(fspath)
  if (foundBefore && foundBefore % PROGRESS_EVERY_FILES === 0) {
    logProgress(foundBefore, log)
  }
}

function logProgress(filesFound: number, log: (line: string) => void): void {
  log(colors.cyan(`${filesFound / 1000}k files processed`))
  const memoryPercent = round((round(bytesToMegabytes(process.memoryUsage().heapTotal)) / ASSUMED_MEMORY_MB) * 100)
  if (memoryPercent >= MEMORY_ALARM_PERCENT) {
    log(colors.red(`${memoryPercent}% memory used`))
  } else if (memoryPercent >= 1) {
    log(colors.yellow(`${memoryPercent}% memory used`))
  }
}

import type { IndexBuild } from './IndexBuild'
import { bytesToMegabytes } from '@bemoje/number/bytesToMegabytes'
import colors from 'ansi-colors'
import { countFileExtension } from './countFileExtension'
import { leadsToFile } from './leadsToFile'
import { round } from 'es-toolkit/math/round'
import { toError } from '@bemoje/fn/toError'
import upath from 'upath'
import walkdir from 'walkdir'

const PROGRESS_EVERY_FILES = 25_000

const ASSUMED_MEMORY_MB = 2000

const MEMORY_ALARM_PERCENT = 85

/**
 * Adds to the build every path in the directory and below it that is no directory, nor a link to one or to nothing,
 * and that the filter lets through. Logs how far it is, and what could not be read.
 */
export function walkDirectory(build: IndexBuild, dirpath: string): Promise<void> {
  const { settings, filter, log } = build
  return new Promise((resolve, reject) => {
    const walker = walkdir(upath.toUnix(dirpath), {
      find_links: true,
      no_return: true,
      return_object: false,
      filter: (walked: string, names: readonly string[]) => {
        const walkedDirpath = upath.toUnix(walked)
        // Which is a directory is not known here: a name without a dot is
        // filtered as one, and a file is filtered when its path is emitted.
        return filter.dir(walkedDirpath)
          ? names.filter((name) => {
              return name.includes('.') || filter.dir(`${walkedDirpath}/${name}`)
            })
          : []
      },
    })

    walker.on('path', (found, stat) => {
      try {
        if (!stat.isDirectory() && (!stat.isSymbolicLink() || leadsToFile(found))) {
          addFile(build, upath.toUnix(found))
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

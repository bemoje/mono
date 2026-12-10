import type { BuildIndexStats } from './BuildIndexStats'
import type { Config } from '../../config'
import type { PathFilter } from './createPathFilter'
import { bytesToMegabytes } from '@bemoje/number/bytesToMegabytes'
import colors from 'ansi-colors'
import { round } from 'es-toolkit/math/round'
import upath from 'upath'
import walkdir from 'walkdir'

/**
 * Adds to `PATHS` every path in the directory and below it that is no directory and that the filter lets through.
 * `log` is told how far it is, and what could not be read.
 */
export function walkDirectory(
  config: Config,
  dirpath: string,
  filter: PathFilter,
  stats: BuildIndexStats,
  PATHS: string[],
  log: (line: string) => void = console.log
): Promise<void> {
  return new Promise((resolve) => {
    const walker = walkdir(upath.toUnix(dirpath), {
      find_links: true,
      no_return: true,
      return_object: false,
      filter: (dpath: string, files: string[]) => {
        dpath = upath.toUnix(dpath)
        // Which is a directory is not known here: a name without a dot is filtered as one, and a file is filtered when
        // its path is emitted.
        return filter.dir(dpath)
          ? files.filter((filename) => filename.includes('.') || filter.dir(`${dpath}/${filename}`))
          : []
      },
    })

    walker.on('path', (fspath, stat) => {
      if (stat.isDirectory()) {
        return
      }
      fspath = upath.toUnix(fspath)
      if (!filter.file(fspath)) {
        return
      }
      if (stats.fileExtensions && stat.isFile()) {
        const ext = upath.extname(fspath).toLowerCase() || ''
        stats.fileExtensions[ext] = (stats.fileExtensions[ext] || 0) + 1
      }
      const index = stats.filesIndexed++
      PATHS[index] = fspath

      if (index % 25_000 === 0 && index) {
        log(colors.cyan(`${index / 1000}k files processed`))
        // Of 2 GB
        const mem = round((round(bytesToMegabytes(process.memoryUsage().heapTotal)) / 2000) * 100)
        if (mem >= 85) {
          log(colors.red(`${mem}% memory used`))
        } else if (mem >= 1) {
          log(colors.yellow(`${mem}% memory used`))
        }
      }
    })

    // Always listened to: an 'error' that nothing listens to is thrown, and would end the run
    walker.on('error', (error: Error) => {
      // The root directory could not be read: the other roots go on
      if (config.printScanErrors) {
        log(error.message)
      }
      resolve()
    })
    walker.on('fail', (fspath) => {
      if (config.printScanErrors) {
        log(`Failed to read path: ${fspath}`)
      }
    })

    walker.on('end', () => {
      resolve()
    })
  })
}

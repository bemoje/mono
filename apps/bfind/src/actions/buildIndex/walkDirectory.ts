import type { BuildIndexStats } from './BuildIndexStats'
import type { Config } from '../../config'
import type { PathFilter } from './createPathFilter'
import { bytesToMegabytes } from '@bemoje/number/bytesToMegabytes'
import colors from 'ansi-colors'
import { round } from 'es-toolkit'
import upath from 'upath'
import walkdir from 'walkdir'

/**
 * Adds to `PATHS` every path in the directory and below it that is no directory and that the filter lets through.
 * A file without an extension is not indexed.
 */
export function walkDirectory(
  config: Config,
  dirpath: string,
  filter: PathFilter,
  stats: BuildIndexStats,
  PATHS: string[]
): Promise<void> {
  return new Promise((resolve) => {
    const walker = walkdir(upath.toUnix(dirpath), {
      find_links: true,
      no_return: true,
      return_object: false,
      filter: (dpath: string, files: string[]) => {
        dpath = upath.toUnix(dpath)
        // Which is a directory is not known here: a name without a dot is taken for one, as a file without an
        // extension is not indexed. A file is filtered when its path is emitted.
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
      if (stat.isFile()) {
        const ext = upath.extname(fspath).toLowerCase()
        if (!ext) {
          return
        }
        stats.fileTypes[ext] = (stats.fileTypes[ext] || 0) + 1
      }
      const index = stats.filesIndexed++
      PATHS[index] = fspath

      if (index % 25_000 === 0 && index) {
        console.log(colors.cyan(`${index / 1000}k files processed`))
        // Of 2 GB
        const mem = round((round(bytesToMegabytes(process.memoryUsage().heapTotal)) / 2000) * 100)
        if (mem >= 85) {
          console.log(colors.red(`${mem}% memory used`))
        } else if (mem >= 1) {
          console.log(colors.yellow(`${mem}% memory used`))
        }
      }
    })

    // Always listened to: an 'error' that nothing listens to is thrown, and would end the run
    walker.on('error', (error: Error) => {
      // The root directory could not be read: the other roots go on
      if (config.printScanErrors) {
        console.log(error.message)
      }
      resolve()
    })
    walker.on('fail', (fspath) => {
      if (config.printScanErrors) {
        console.log(`Failed to read path: ${fspath}`)
      }
    })

    walker.on('end', () => {
      resolve()
    })
  })
}

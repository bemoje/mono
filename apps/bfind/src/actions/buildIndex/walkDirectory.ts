import type { BuildIndexStats } from './BuildIndexStats'
import type { Config } from '../../config'
import type { PathFilter } from '../../util/PathFilter'
import type { TrieMap } from '../../util/TrieMap'
import { bytesToMegabytes } from '@bemoje/number/bytesToMegabytes'
import colors from 'ansi-colors'
import { isWindows } from '@bemoje/os/isWindows'
import { normalizeKeys } from '../../util/normalizeKeys'
import path from 'node:path'
import { round } from 'es-toolkit'
import walkdir from 'walkdir'

const isWin = isWindows()
const regexReplace = /\\+/g

export function walkDirectory(
  config: Config,
  dirpath: string,
  filter: PathFilter,
  stats: BuildIndexStats,
  PATHS: string[],
  TRIE: TrieMap<Set<number>>
): Promise<void> {
  return new Promise((resolve) => {
    if (isWin) {
      dirpath = dirpath.replaceAll(regexReplace, '/')
    }
    const walker = walkdir(dirpath, {
      find_links: true,
      no_return: true,
      return_object: false,
      filter: (dpath: string, files: string[]) => {
        if (isWin) {
          dpath = dpath.replaceAll(regexReplace, '/')
        }
        if (!filter.validate('dirpath', dpath)) {
          return []
        }
        return files.filter((filename) => {
          return filename.includes('.')
            ? filter.validate('filename', filename) && filter.validate('filepath', `${dpath}/${filename}`)
            : filter.validate('dirpath', `${dpath}/${filename}`)
        })
      },
    })

    walker.on('path', (fspath, stat) => {
      if (isWin) {
        fspath = fspath.replaceAll(regexReplace, '/')
      }
      if (stat.isFile()) {
        const ext = path.extname(fspath).toLowerCase()
        if (!ext) {
          return
        }
        stats.fileTypes[ext] = (stats.fileTypes[ext] || 0) + 1
      }
      const index = stats.filesIndexed++
      PATHS[index] = fspath
      const normalized = normalizeKeys(config, path.basename(fspath), stat.isDirectory())
      for (const word of normalized) {
        stats.keywordsIndexed++
        for (let j = 0; j < word.length - 1; j++) {
          const key = word.slice(j)
          const indices = TRIE.get(key)
          if (indices) {
            if (!indices.has(index)) {
              indices.add(index)
              stats.fileRefsIndexed++
            }
          } else {
            TRIE.set(key, new Set([index]))
            stats.fileRefsIndexed++
          }
        }
      }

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

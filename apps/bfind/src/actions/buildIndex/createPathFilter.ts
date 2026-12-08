import type { Config } from '../../config'
import { PathFilter } from '../../util/PathFilter'
import { normalizeFileExtension } from '../../util/normalizeFileExtension'
import { normalizePathSep } from '../../util/normalizePathSep'

export function createPathFilter(config: Config): PathFilter {
  const filter = new PathFilter()
  const flags = config.caseInsensitive ? 'i' : ''

  for (const reg of config.ignoreDirpaths) {
    filter.ignore('dirpath', new RegExp(reg, flags))
  }

  for (const reg of config.ignoreFilepaths) {
    filter.ignore('filepath', new RegExp(reg, flags))
  }

  const extensions = config.ignoreFileExtensions
    .map(normalizeFileExtension)
    .filter((ext) => ext.length > 1)
    .map((ext) => ext.slice(1))
    .sort()
  if (extensions.length) {
    filter.ignore('filename', new RegExp(`${String.raw`\.(` + extensions.join('|')})$`, 'i'))
  }

  if (config.printScanIgnored) {
    filter.on('invalid', (kind, fspath) => {
      console.log(`Ignored ${kind}: ${normalizePathSep(fspath)}`)
    })
  }
  return filter
}

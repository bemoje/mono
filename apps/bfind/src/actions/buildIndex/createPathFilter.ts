import type { Config } from '../../config'
import { createMatcher } from '../../util/createMatcher'
import { getFileTypes } from '../../util/getFileTypes'
import upath from 'upath'

export type PathFilter = { dir: (dirpath: string) => boolean; file: (filepath: string) => boolean }

/** Whether a directory or a file is to be indexed, by the ignore settings of the config. `log` is told what is ignored. */
export function createPathFilter(config: Config, log: (line: string) => void): PathFilter {
  const nocase = config.caseInsensitive
  const types = getFileTypes(config)
  const unknown = config.ignoreTypes.filter((name) => {
    return !types[name]
  })
  if (unknown.length) {
    throw new Error(
      `Unknown file types in ignoreTypes of the config: ${unknown.join(', ')}. See bfind config types.`
    )
  }
  const ignores = {
    'directory path': createMatcher(config.ignoreDirpathsRegex, config.ignoreDirpathsGlob, nocase),
    'directory name': createMatcher(config.ignoreDirnamesRegex, config.ignoreDirnamesGlob, nocase),
    'file path': createMatcher(config.ignoreFilepathsRegex, config.ignoreFilepathsGlob, nocase),
    'file name': createMatcher(config.ignoreFilenamesRegex, config.ignoreFilenamesGlob, nocase),
    'file extension': createMatcher(
      config.ignoreFileExtensionsRegex,
      config.ignoreFileExtensionsGlob.map((glob) => {
        return glob.replace(/^\./, '')
      }),
      true
    ),
    'file type': createMatcher(
      [],
      config.ignoreTypes.flatMap((name) => {
        return types[name]
      }),
      nocase
    ),
  }
  const ignored = (by: keyof typeof ignores, value: string, fspath: string) => {
    if (!ignores[by](value)) {
      return false
    }
    if (config.printScanIgnored) {
      log(`Ignored by ${by}: ${fspath}`)
    }
    return true
  }
  return {
    dir: (dirpath) => {
      return (
        !ignored('directory path', dirpath, dirpath) &&
        !ignored('directory name', upath.basename(dirpath), dirpath)
      )
    },
    file: (filepath) => {
      const filename = upath.basename(filepath)
      return (
        !ignored('file path', filepath, filepath) &&
        !ignored('file name', filename, filepath) &&
        !ignored('file extension', upath.extname(filename).slice(1), filepath) &&
        !ignored('file type', filename, filepath)
      )
    },
  }
}

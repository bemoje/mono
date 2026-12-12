import type { Config } from '../../config'
import { createMatcher } from '../../util/createMatcher'
import { getFileTypes } from '../../util/getFileTypes'
import upath from 'upath'

/** What of a path an ignore setting of the config is about. */
type IgnoredBy = 'directory path' | 'directory name' | 'file path' | 'file name' | 'file extension' | 'file type'

/**
 * Whether a directory or a file is to be indexed, by the ignore settings of the config. `log` is told what is
 * ignored. `dir` and `file` can be passed on by themselves, as to `filter` of an array.
 */
export class PathFilter {
  private readonly config: Config
  private readonly log: (line: string) => void
  private readonly ignores: Record<IgnoredBy, (text: string) => boolean>

  constructor(config: Config, log: (line: string) => void) {
    this.config = config
    this.log = log
    this.ignores = ignoresOf(config)
  }

  /** Whether a directory is to be indexed. */
  readonly dir = (dirpath: string): boolean => {
    return (
      !this.ignored('directory path', dirpath, dirpath) &&
      !this.ignored('directory name', upath.basename(dirpath), dirpath)
    )
  }

  /** Whether a file is to be indexed. */
  readonly file = (filepath: string): boolean => {
    const filename = upath.basename(filepath)
    return (
      !this.ignored('file path', filepath, filepath) &&
      !this.ignored('file name', filename, filepath) &&
      !this.ignored('file extension', upath.extname(filename).slice(1), filepath) &&
      !this.ignored('file type', filename, filepath)
    )
  }

  private ignored(by: IgnoredBy, value: string, fspath: string): boolean {
    if (!this.ignores[by](value)) {
      return false
    }
    if (this.config.printScanIgnored) {
      this.log(`Ignored by ${by}: ${fspath}`)
    }
    return true
  }
}

/** What matches the ignore settings of the config, each by what of a path it is about. */
function ignoresOf(config: Config): Record<IgnoredBy, (text: string) => boolean> {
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
  return {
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
}

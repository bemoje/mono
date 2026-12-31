import type { Config } from '../../config'
import { createMatcher } from '../../util/createMatcher'
import upath from 'upath'

type IgnoredBy = 'directory path' | 'directory name' | 'file path' | 'file name' | 'file extension'

/**
 * Whether a directory or a file is to be indexed, by the ignore settings of the config, and logs what is ignored.
 * What it answers about a directory and about a file can be passed on by itself, as to the filter of an array.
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
      !this.ignored('file extension', upath.extname(filename).slice(1), filepath)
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

function ignoresOf(config: Config): Record<IgnoredBy, (text: string) => boolean> {
  const nocase = config.caseInsensitive
  return {
    'directory path': createMatcher(config.ignoreDirpathsRegex, config.ignoreDirpathsGlob, { nocase }),
    'directory name': createMatcher(config.ignoreDirnamesRegex, config.ignoreDirnamesGlob, { nocase }),
    'file path': createMatcher(config.ignoreFilepathsRegex, config.ignoreFilepathsGlob, { nocase }),
    'file name': createMatcher(config.ignoreFilenamesRegex, config.ignoreFilenamesGlob, { nocase }),
    'file extension': createMatcher(
      config.ignoreFileExtensionsRegex,
      config.ignoreFileExtensionsGlob.map((glob) => {
        return glob.replace(/^\./, '')
      }),
      { nocase: true }
    ),
  }
}

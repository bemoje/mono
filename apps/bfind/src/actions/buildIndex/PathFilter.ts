import type { IndexBuild } from './IndexBuild'
import { createMatcher } from '../../util/createMatcher'
import { isWindows } from '@bemoje/os/isWindows'
import upath from 'upath'

type IgnoredBy = 'directory path' | 'directory name' | 'file path' | 'file name' | 'file extension'

/**
 * Whether a directory or a file is to be indexed, by what is ignored, and logs what is.
 * What it answers about a directory and about a file can be passed on by itself, as to the filter of an array.
 */
export class PathFilter {
  private readonly settings: IndexBuild['settings']
  private readonly log: (line: string) => void
  private readonly ignores: Record<IgnoredBy, (text: string) => boolean>

  constructor(settings: IndexBuild['settings'], log: (line: string) => void) {
    this.settings = settings
    this.log = log
    this.ignores = ignoresOf(settings)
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
    if (this.settings.printScanIgnored) {
      this.log(`Ignored by ${by}: ${fspath}`)
    }
    return true
  }
}

function ignoresOf(settings: IndexBuild['settings']): Record<IgnoredBy, (text: string) => boolean> {
  // as the platform names its files
  const nocase = !!isWindows()
  return {
    'directory path': createMatcher(settings.ignoreDirpathsRegex, settings.ignoreDirpathsGlob, { nocase }),
    'directory name': createMatcher(settings.ignoreDirnamesRegex, settings.ignoreDirnamesGlob, { nocase }),
    'file path': createMatcher(settings.ignoreFilepathsRegex, settings.ignoreFilepathsGlob, { nocase }),
    'file name': createMatcher(settings.ignoreFilenamesRegex, settings.ignoreFilenamesGlob, { nocase }),
    'file extension': createMatcher(
      settings.ignoreFileExtensionsRegex,
      settings.ignoreFileExtensionsGlob.map((glob) => {
        // after the `!` that negate it
        return glob.replace(/^(!*)\./, '$1')
      }),
      { nocase: true }
    ),
  }
}

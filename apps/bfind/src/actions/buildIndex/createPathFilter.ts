import type { Config } from '../../config'
import picomatch from 'picomatch'
import upath from 'upath'

export type PathFilter = { dir: (dirpath: string) => boolean; file: (filepath: string) => boolean }

/** Whether a directory or a file is to be indexed, by the ignore settings of the config. */
export function createPathFilter(config: Config): PathFilter {
  const nocase = config.caseInsensitive
  const ignores = {
    'directory path': matcher(config.ignoreDirpathsRegex, config.ignoreDirpathsGlob, nocase),
    'directory name': matcher(config.ignoreDirnamesRegex, config.ignoreDirnamesGlob, nocase),
    'file path': matcher(config.ignoreFilepathsRegex, config.ignoreFilepathsGlob, nocase),
    'file name': matcher(config.ignoreFilenamesRegex, config.ignoreFilenamesGlob, nocase),
    'file extension': matcher(
      config.ignoreFileExtensionsRegex,
      config.ignoreFileExtensionsGlob.map((glob) => glob.replace(/^\./, '')),
      true
    ),
  }
  const ignored = (by: keyof typeof ignores, value: string, fspath: string) => {
    if (!ignores[by](value)) {
      return false
    }
    if (config.printScanIgnored) {
      console.log(`Ignored by ${by}: ${fspath}`)
    }
    return true
  }
  return {
    dir: (dirpath) =>
      !ignored('directory path', dirpath, dirpath) && !ignored('directory name', upath.basename(dirpath), dirpath),
    file: (filepath) => {
      const filename = upath.basename(filepath)
      return (
        !ignored('file path', filepath, filepath) &&
        !ignored('file name', filename, filepath) &&
        !ignored('file extension', upath.extname(filename).slice(1), filepath)
      )
    },
  }
}

/** Whether a string matches one of the regexes or globs. The globs are made into one regex. */
function matcher(regexes: string[], globs: string[], nocase: boolean): (s: string) => boolean {
  const flags = nocase ? 'i' : ''
  const res = regexes.map((regex) => new RegExp(regex, flags))
  if (globs.length) {
    const sources = globs.map((glob) => picomatch.makeRe(glob, { dot: true, nocase }).source)
    res.push(new RegExp(sources.map((source) => `(?:${source})`).join('|'), flags))
  }
  return (s) => res.some((re) => re.test(s))
}

import fs from 'fs-extra'
import { globSync } from 'glob'
import upath from 'upath'

/**
 * The directories that the globs match, without those inside another of them, sorted: as roots to walk, which then
 * find each file once. Each is the path as written on disk, with forward slashes: `c:/x`, `C:\x\` and `C:/X` are one
 * directory on Windows. A path is a glob too, unless its name has glob syntax: `data[1]` is written `data[[]1]`. On
 * Windows a backslash is a path separator, not an escape. A relative glob is taken from the current working directory.
 */
export function resolveDirpathGlobs(globs: readonly string[]): string[] {
  const dirpaths = globSync(
    globs.map((glob) => {
      return `${glob}/`
    }),
    { dot: true, windowsPathsNoEscape: process.platform === 'win32' }
  )
  const unique = [
    ...new Set(
      dirpaths.map((dirpath) => {
        return upath.toUnix(fs.realpathSync.native(dirpath))
      })
    ),
  ]
  return unique
    .filter((dirpath) => {
      return !unique.some((other) => {
        return other !== dirpath && dirpath.startsWith(other.endsWith('/') ? other : `${other}/`)
      })
    })
    .sort()
}

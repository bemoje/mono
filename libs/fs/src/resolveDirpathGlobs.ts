import fs from 'fs-extra'
import { globSync } from 'glob'
import { hasErrorCode } from './internal/hasErrorCode'
import { isDeadPathError } from './internal/isDeadPathError'
import { toError } from '@bemoje/object/toError'
import upath from 'upath'

/** The codes of the errors for a path that the user has no right to resolve. */
const NO_RIGHT_CODES = ['EACCES', 'EPERM'] as const

/**
 * The directories that the globs match, without those inside another of them, sorted: as roots to walk, which then
 * find each file once. Each is the path as written on disk, with forward slashes: `c:/x`, `C:\x\` and `C:/X` are one
 * directory on Windows. A path is a glob too, unless its name has glob syntax: `data[1]` is written `data[[]1]`. On
 * Windows a backslash is a path separator, not an escape. A relative glob is taken from the current working directory.
 * Left out is what a glob matches but is no directory to walk: a link that leads to nothing, to a file or into a loop,
 * and a directory that there is no right to resolve, as `System Volume Information` on Windows.
 */
export function resolveDirpathGlobs(globs: readonly string[]): string[] {
  const dirpaths = globSync(
    globs.map((glob) => {
      return `${glob}/`
    }),
    { dot: true, windowsPathsNoEscape: process.platform === 'win32' }
  )
  const unique = [...new Set(dirpaths.flatMap(resolveDirpath))]
  return unique
    .filter((dirpath) => {
      return !unique.some((other) => {
        return other !== dirpath && dirpath.startsWith(other.endsWith('/') ? other : `${other}/`)
      })
    })
    .sort()
}

/** The directory as written on disk, or none where there is no directory to walk. */
function resolveDirpath(dirpath: string): string[] {
  try {
    const resolved = fs.realpathSync.native(dirpath)
    return fs.statSync(resolved).isDirectory() ? [upath.toUnix(resolved)] : []
  } catch (error) {
    if (isDeadPathError(error) || hasErrorCode(error, NO_RIGHT_CODES)) {
      return []
    }
    throw toError(error)
  }
}

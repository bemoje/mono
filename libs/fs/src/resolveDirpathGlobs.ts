import fs from 'fs-extra'
import { globSync } from 'glob'
import { hasMagic } from 'glob'
import { isDeadPathError } from './isDeadPathError'
import { isUnreadableError } from './isUnreadableError'
import { toError } from '@bemoje/fn/toError'
import { unescape } from 'glob'
import upath from 'upath'

// Told of a directory that is left out for an error.
type OnUnresolvable = (dirpath: string, error: Error) => void

type Failure = [dirpath: string, error: Error]

/**
 * The directories that the globs match, without those inside another of them, sorted: as roots to walk, which then
 * find each file once. Each is the path as written on disk, with forward slashes: `c:/x`, `C:\x\` and `C:/X` are one
 * directory on Windows. A path is a glob too, unless its name has glob syntax: `data[1]` is written `data[[]1]`. On
 * Windows a backslash is a path separator, not an escape. A relative glob is taken from the current working directory.
 * Left out is what a glob matches but is no directory to walk: a link that leads to nothing, to a file or into a loop,
 * and a directory that cannot be read: there is no right to it, as to `System Volume Information` on Windows, it is in
 * use, or its share cannot be reached.
 *
 * `onUnresolvable` is told once of each directory left out for an error, of one that cannot be listed, so that what a
 * glob would match in it is missed, and of one named without wildcards that fails so that the glob does not even match
 * it.
 */
export function resolveDirpathGlobs(
  globs: readonly string[],
  onUnresolvable: OnUnresolvable = () => {}
): string[] {
  const tell = tellingOnce(onUnresolvable)
  const matches = matchDirpaths(globs, tell)
  const unique = [
    ...new Set(
      matches.flatMap((match) => {
        return resolveDirpath(match, tell)
      })
    ),
  ]
  tellUnmatched(globs, matches, tell)
  return unique
    .filter((dirpath) => {
      return !unique.some((other) => {
        return other !== dirpath && dirpath.startsWith(other.endsWith('/') ? other : `${other}/`)
      })
    })
    .sort()
}

// Tells of each directory once, however its path is written.
function tellingOnce(onUnresolvable: OnUnresolvable): OnUnresolvable {
  const told = new Set<string>()
  return (dirpath, error) => {
    const key = toDirpathKey(dirpath)
    if (!told.has(key)) {
      told.add(key)
      onUnresolvable(dirpath, error)
    }
  }
}

// What the globs match. Tells of what cannot be listed or looked at for it:
// glob says nothing of that.
function matchDirpaths(globs: readonly string[], onUnresolvable: OnUnresolvable): string[] {
  const failures: Failure[] = []
  const linkFailures: Failure[] = []
  const matches = globSync(
    globs.map((glob) => {
      return `${glob}/`
    }),
    {
      dot: true,
      windowsPathsNoEscape: process.platform === 'win32',
      fs: {
        lstatSync: (dirpath) => {
          return noting(failures, dirpath, () => {
            return fs.lstatSync(dirpath)
          })
        },
        readdirSync: (dirpath, options) => {
          return noting(failures, dirpath, () => {
            return fs.readdirSync(dirpath, options)
          })
        },
        // glob follows a link to see whether it leads to a directory,
        // and leaves it out when that fails
        realpathSync: (linkpath) => {
          return noting(linkFailures, linkpath, () => {
            return fs.realpathSync.native(linkpath)
          })
        },
      },
    }
  )
  // after the glob, which takes any error that is thrown inside it for an empty
  // directory
  for (const [dirpath, failure] of failures) {
    if (isUnreadableError(failure)) {
      onUnresolvable(dirpath, failure)
    } else if (!isDeadPathError(failure)) {
      throw failure
    }
  }
  for (const [linkpath, failure] of linkFailures) {
    tellLeftOut(linkpath, failure, onUnresolvable)
  }
  return matches
}

// Keeps a failure of a call that glob makes, which glob itself tells no one of.
function noting<T>(failures: Failure[], dirpath: string, call: () => T): T {
  try {
    return call()
  } catch (error) {
    const failure = toError(error)
    failures.push([upath.resolve(dirpath), failure])
    throw failure
  }
}

// The directory as written on disk, or none where there is no directory to
// walk.
function resolveDirpath(dirpath: string, onUnresolvable: OnUnresolvable): string[] {
  try {
    const resolved = fs.realpathSync.native(dirpath)
    return fs.statSync(resolved).isDirectory() ? [upath.toUnix(resolved)] : []
  } catch (error) {
    tellLeftOut(upath.resolve(dirpath), toError(error), onUnresolvable)
    return []
  }
}

// Tells of a directory left out because it leads nowhere or cannot be read,
// and throws any other failure.
function tellLeftOut(dirpath: string, failure: Error, onUnresolvable: OnUnresolvable): void {
  if (!isDeadPathError(failure) && !isUnreadableError(failure)) {
    throw failure
  }
  onUnresolvable(dirpath, failure)
}

// Tells why a directory that is named without wildcards and not matched fails:
// the glob says nothing of it.
function tellUnmatched(
  globs: readonly string[],
  matches: readonly string[],
  onUnresolvable: OnUnresolvable
): void {
  const matched = new Set(matches.map(toDirpathKey))
  for (const dirpath of namedDirpaths(globs)) {
    if (matched.has(toDirpathKey(dirpath))) {
      continue
    }
    try {
      fs.statSync(fs.realpathSync.native(dirpath))
    } catch (error) {
      onUnresolvable(dirpath, toError(error))
    }
  }
}

// The absolute paths of the globs that name one directory, as they have no
// wildcards.
function namedDirpaths(globs: readonly string[]): string[] {
  const options = { magicalBraces: true, windowsPathsNoEscape: process.platform === 'win32' }
  return globs
    .filter((glob) => {
      return !hasMagic(glob, options)
    })
    .map((glob) => {
      return upath.resolve(unescape(glob, options))
    })
}

// The same for every way to write the path of one directory.
function toDirpathKey(dirpath: string): string {
  const absolute = upath.resolve(dirpath)
  return process.platform === 'win32' ? absolute.toLowerCase() : absolute
}

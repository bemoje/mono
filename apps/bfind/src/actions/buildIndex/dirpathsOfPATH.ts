import fs from 'fs-extra'
import path from 'node:path'
import { toError } from '@bemoje/object/toError'
import upath from 'upath'

/** The codes of the errors for a directory that is gone, whose links loop or that there is no right to. */
const UNRESOLVABLE_CODES: ReadonlySet<unknown> = new Set(['ENOENT', 'ENOTDIR', 'ELOOP', 'EACCES', 'EPERM'])

/**
 * The directories of the PATH environment variable that are there, each once, as written on disk and with forward
 * slashes. One that is not absolute is left out: which directory it is depends on where the index is built. So is one
 * that cannot be resolved, as for lack of rights, and `onUnresolvable` is given why.
 */
export function dirpathsOfPATH(
  PATH: string = process.env.PATH ?? '',
  onUnresolvable: (error: Error) => void = () => {}
): string[] {
  const dirpaths = PATH.split(path.delimiter)
    .map((dirpath) => {
      return dirpath.trim().replace(/^"(.*)"$/, '$1')
    })
    .filter((dirpath) => {
      return upath.isAbsolute(dirpath) && fs.existsSync(dirpath)
    })
    .flatMap((dirpath) => {
      return resolveDirpath(dirpath, onUnresolvable)
    })
  return [...new Set(dirpaths)]
}

/** The directory as written on disk, with forward slashes, or none where there is no directory to read. */
function resolveDirpath(dirpath: string, onUnresolvable: (error: Error) => void): string[] {
  try {
    return fs.statSync(dirpath).isDirectory() ? [upath.toUnix(fs.realpathSync.native(dirpath))] : []
  } catch (error) {
    const failure = toError(error)
    if (!UNRESOLVABLE_CODES.has((failure as NodeJS.ErrnoException).code)) {
      throw failure
    }
    onUnresolvable(failure)
    return []
  }
}

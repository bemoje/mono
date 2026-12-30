import fs from 'fs-extra'
import upath from 'upath'

/**
 * The links on the way from a directory to a path in it, in that order, the path itself included and the directory not. A
 * junction of Windows is a link too. None is found where the path is not there.
 */
export function findLinksInPath(
  dirpath: string,
  /** From the directory, normalised, with forward slashes. */
  path: string
): string[] {
  const names = path.split('/')
  return names
    .map((_, index) => {
      return upath.join(dirpath, ...names.slice(0, index + 1))
    })
    .filter((step) => {
      return fs.lstatSync(step, { throwIfNoEntry: false })?.isSymbolicLink()
    })
}

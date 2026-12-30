import fs from 'fs-extra'
import upath from 'upath'

/**
 * The links on the way from a folder to a path in it, in that order, the path itself included and the folder not. A
 * junction of Windows is a link too. None is found where the path is not there.
 */
export function findLinksInPath(
  dirpath: string,
  /** From the folder, normalised, with forward slashes. */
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

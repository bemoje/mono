import fs from 'fs-extra'
import upath from 'upath'

/**
 * The first link on the way from a folder to a path in it, the path itself included and the folder not. A junction of
 * Windows is a link too. Undefined when there is none, also when the path is not there.
 */
export function findLinkInPath(
  dirpath: string,
  /** From the folder, normalised, with forward slashes. */
  path: string
): string | undefined {
  const names = path.split('/')
  return names
    .map((_, index) => {
      return upath.join(dirpath, ...names.slice(0, index + 1))
    })
    .find((step) => {
      return fs.lstatSync(step, { throwIfNoEntry: false })?.isSymbolicLink()
    })
}

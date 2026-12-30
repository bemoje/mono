import { findLinkInPath } from './findLinkInPath'
import { isOutsideFolder } from './isOutsideFolder'
import upath from 'upath'

/**
 * The absolute path of what may be removed, emptied or replaced in a folder. Devkit takes the path of every removal in
 * the repo from here, so it removes nothing that a link leads to.
 *
 * @throws If the path is not inside the folder, or is a link or behind one.
 */
export function resolveRemovable(
  /** The folder the caller works for. A link to it is followed. */
  dirpath: string,
  /** Absolute, or from the folder. */
  path: string
): string {
  const removable = upath.resolve(dirpath, path)
  const inside = upath.relative(dirpath, removable)
  if (!inside || isOutsideFolder(inside)) {
    throw new Error(`${removable} is not inside ${dirpath}, so it is not removed.`)
  }
  const link = findLinkInPath(dirpath, inside)
  if (link) {
    throw new Error(`${link} is a link, and nothing is removed through one: remove the link, and run this again.`)
  }
  return removable
}

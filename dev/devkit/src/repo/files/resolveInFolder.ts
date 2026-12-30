import { findLinksInPath } from './findLinksInPath'
import { isOutsideFolder } from './isOutsideFolder'
import upath from 'upath'

/**
 * The absolute path of what is in a folder, and the links on the way to it.
 *
 * @throws If the path is not inside the folder, as it is written.
 */
export function resolveInFolder(
  dirpath: string,
  /** Absolute, or from the folder. */
  path: string
): { resolved: string; links: string[] } {
  const resolved = upath.resolve(dirpath, path)
  const inside = upath.relative(dirpath, resolved)
  if (!inside || isOutsideFolder(inside)) {
    throw new Error(`${resolved} is not inside ${dirpath}, so it is left as it is.`)
  }
  return { resolved, links: findLinksInPath(dirpath, inside) }
}

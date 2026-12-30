import { findLinksInPath } from './findLinksInPath'
import { isOutsideDirectory } from './isOutsideDirectory'
import upath from 'upath'

/**
 * The absolute path of what is in a directory, and the links on the way to it.
 *
 * @throws If the path is not inside the directory, as it is written.
 */
export function resolveInDirectory(
  dirpath: string,
  /** Absolute, or from the directory. */
  path: string
): { resolved: string; links: string[] } {
  const resolved = upath.resolve(dirpath, path)
  const inside = upath.relative(dirpath, resolved)
  if (!inside || isOutsideDirectory(inside)) {
    throw new Error(`${resolved} is not inside ${dirpath}, so it is left as it is.`)
  }
  return { resolved, links: findLinksInPath(dirpath, inside) }
}

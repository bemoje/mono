import fs from 'fs-extra'
import { isOutsideDirectory } from './isOutsideDirectory'
import { resolveInDirectory } from './resolveInDirectory'
import upath from 'upath'

/**
 * The absolute path of what may be written in a directory. Devkit and the work app take the path of every write from here,
 * so they write nothing outside the directory they work for. A link that stays in the directory is followed.
 *
 * @throws If the path is not inside the directory, or is a link, or behind one, that leads out of it or to nothing.
 */
export function resolveWritable(
  /** The directory the caller works for. A link to it is followed. */
  dirpath: string,
  /** Absolute, or from the directory. */
  path: string
): string {
  const { resolved, links } = resolveInDirectory(dirpath, path)
  const leadingOut = links.find((link) => {
    return !leadsInto(dirpath, link)
  })
  if (leadingOut) {
    throw new Error(
      `${leadingOut} is a link that leads out of ${dirpath} or to nothing, and nothing is written through one: remove the link, and run this again.`
    )
  }
  return resolved
}

function leadsInto(dirpath: string, link: string): boolean {
  // A write through a link to nothing makes what it names, wherever that is
  return fs.existsSync(link)
    ? !isOutsideDirectory(upath.relative(fs.realpathSync.native(dirpath), fs.realpathSync.native(link)))
    : false
}

import fs from 'fs-extra'
import { isOutsideFolder } from './isOutsideFolder'
import { resolveInFolder } from './resolveInFolder'
import upath from 'upath'

/**
 * The absolute path of what may be written in a folder. Devkit and the work app take the path of every write from here,
 * so they write nothing outside the folder they work for. A link that stays in the folder is followed.
 *
 * @throws If the path is not inside the folder, or is a link, or behind one, that leads out of it or to nothing.
 */
export function resolveWritable(
  /** The folder the caller works for. A link to it is followed. */
  dirpath: string,
  /** Absolute, or from the folder. */
  path: string
): string {
  const { resolved, links } = resolveInFolder(dirpath, path)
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
    ? !isOutsideFolder(upath.relative(fs.realpathSync.native(dirpath), fs.realpathSync.native(link)))
    : false
}

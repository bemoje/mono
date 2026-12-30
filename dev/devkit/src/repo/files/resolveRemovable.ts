import { resolveInDirectory } from './resolveInDirectory'

/**
 * The absolute path of what may be removed, emptied, moved or replaced in a directory. Devkit and the work app take
 * the path of every removal from here, so they remove nothing that a link leads to.
 *
 * @throws If the path is not inside the directory, or is a link or behind one.
 */
export function resolveRemovable(
  /** The directory the caller works for. A link to it is followed. */
  dirpath: string,
  /** Absolute, or from the directory. */
  path: string
): string {
  const { resolved, links } = resolveInDirectory(dirpath, path)
  if (links.length) {
    throw new Error(
      `${links[0]} is a link, and nothing is removed through one: remove the link, and run this again.`
    )
  }
  return resolved
}

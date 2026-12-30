import { resolveInFolder } from './resolveInFolder'

/**
 * The absolute path of what may be removed, emptied, moved or replaced in a folder. Devkit takes the path of every
 * removal from here, so it removes nothing that a link leads to.
 *
 * @throws If the path is not inside the folder, or is a link or behind one.
 */
export function resolveRemovable(
  /** The folder the caller works for. A link to it is followed. */
  dirpath: string,
  /** Absolute, or from the folder. */
  path: string
): string {
  const { resolved, links } = resolveInFolder(dirpath, path)
  if (links.length) {
    throw new Error(
      `${links[0]} is a link, and nothing is removed through one: remove the link, and run this again.`
    )
  }
  return resolved
}

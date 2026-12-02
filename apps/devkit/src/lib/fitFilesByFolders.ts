/**
 * Makes a list of files fit on one command line by putting folders in place of files: when the list is too long, the
 * files of a folder are replaced by the folder (with a `/` at the end), a folder's paths by its parent, and so on,
 * until the list fits. Each path is counted with a space and room for two quotes. The deepest folder is replaced
 * first, and of those the one that holds the most paths of the list, so that as few other files as possible come
 * along; a file stays as it is for as long as the list fits.
 *
 * A tool given the result works on every file given, and on the other files of those folders too: more than it was
 * asked to, which is never wrong.
 *
 * @param files - From the root, with forward slashes.
 * @returns The list as it is when it fits; otherwise the files and folders, sorted. Undefined when not even the
 * folders at the top fit: then it is the whole repo, a tool with no list.
 * @throws {TypeError} If `maxChars` is not a positive number.
 */
export function fitFilesByFolders(files: readonly string[], maxChars: number): string[] | undefined {
  if (!(maxChars > 0)) {
    throw new TypeError(`maxChars must be a positive number, got ${maxChars}`)
  }
  let chars = files.reduce((sum, file) => sum + file.length + 3, 0)
  if (chars <= maxChars) {
    return [...files]
  }
  let paths = new Set(files)
  while (chars > maxChars) {
    const folder = folderToReplace(paths)
    if (folder === undefined) {
      return undefined
    }
    const inside = [...paths].filter((path) => path.startsWith(folder))
    paths = new Set([...[...paths].filter((path) => !path.startsWith(folder)), folder])
    chars += folder.length + 3 - inside.reduce((sum, path) => sum + path.length + 3, 0)
  }
  return [...paths].sort()
}

/**
 * The folder whose paths are replaced next: of the folders that hold a path of the list, the deepest, and of those the
 * one that holds the most of them. Undefined when every path is at the top.
 */
function folderToReplace(paths: ReadonlySet<string>): string | undefined {
  const counts = new Map<string, number>()
  for (const path of paths) {
    const segments = path.replace(/\/$/, '').split('/')
    if (segments.length > 1) {
      const folder = `${segments.slice(0, -1).join('/')}/`
      counts.set(folder, (counts.get(folder) ?? 0) + 1)
    }
  }
  const depthOf = (folder: string) => folder.split('/').length
  let best: string | undefined
  for (const [folder, count] of counts) {
    if (
      best === undefined ||
      depthOf(folder) > depthOf(best) ||
      (depthOf(folder) === depthOf(best) && count > counts.get(best)!)
    ) {
      best = folder
    }
  }
  return best
}

import { getOrCreate } from '@bemoje/object/getOrCreate'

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
 * @returns The list as it is when it fits; otherwise the files and folders, sorted. Undefined when not even the
 * folders at the top fit: then it is the whole repo, a tool with no list.
 * @throws A TypeError if `maxChars` is not a positive number.
 */
export function fitFilesByFolders(
  /** From the root, with forward slashes. */
  files: readonly string[],
  maxChars: number
): string[] | undefined {
  if (!(maxChars > 0)) {
    throw new TypeError(`maxChars must be a positive number, got ${maxChars}`)
  }
  let chars = files.reduce((sum, file) => {
    return sum + file.length + 3
  }, 0)
  if (chars <= maxChars) {
    return [...files]
  }
  // The paths by the folder each is in, in the order of the list, and the
  // folders by their depth
  const atTop = new Set<string>()
  const pathsByFolder = new Map<string, Set<string>>()
  const foldersByDepth = new Map<number, string[]>()
  // Puts a path in its folder, and says whether it was not there yet
  const put = (path: string): boolean => {
    const folder = folderOf(path)
    let siblings = folder === undefined ? atTop : pathsByFolder.get(folder)
    if (folder !== undefined && siblings === undefined) {
      siblings = new Set()
      pathsByFolder.set(folder, siblings)
      const depth = folder.split('/').length
      getOrCreate(foldersByDepth, depth, () => {
        return []
      }).push(folder)
    }
    const isNew = !siblings!.has(path)
    siblings!.add(path)
    return isNew
  }
  files.forEach(put)
  // A folder that is replaced is a path of its parent, one level up: no folder
  // of the level it was on changes
  for (let depth = Math.max(...foldersByDepth.keys()); chars > maxChars; depth--) {
    const folders = foldersByDepth.get(depth)
    if (folders === undefined) {
      return undefined
    }
    const sizeOf = (folder: string) => {
      return pathsByFolder.get(folder)!.size
    }
    for (const folder of folders.toSorted((a, b) => {
      return sizeOf(b) - sizeOf(a)
    })) {
      if (chars <= maxChars) {
        break
      }
      for (const path of pathsByFolder.get(folder)!) {
        chars -= path.length + 3
      }
      pathsByFolder.delete(folder)
      chars += put(folder) ? folder.length + 3 : 0
    }
  }
  return [
    ...atTop,
    ...[...pathsByFolder.values()].flatMap((paths) => {
      return [...paths]
    }),
  ].sort()
}

// The folder a path is in, with a `/` at the end. Undefined for a path at the
// top.
function folderOf(path: string): string | undefined {
  const at = path.lastIndexOf('/', path.length - 2)
  return at === -1 ? undefined : path.slice(0, at + 1)
}

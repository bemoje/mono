import { getOrCreate } from '@bemoje/object/getOrCreate'

/**
 * Makes a list of files fit on one command line by putting directories in place of files: when the list is too long, the
 * files of a directory are replaced by the directory (with a `/` at the end), a directory's paths by its parent, and so on,
 * until the list fits. Each path is counted with a space and room for two quotes. The deepest directory is replaced
 * first, and of those the one that holds the most paths of the list, so that as few other files as possible come
 * along; a file stays as it is for as long as the list fits.
 *
 * A tool given the result works on every file given, and on the other files of those directories too: more than it was
 * asked to, which is never wrong.
 *
 * @returns The list as it is when it fits; otherwise the files and directories, sorted. Undefined when not even the
 * directories at the top fit: then it is the whole repo, a tool with no list.
 * @throws A TypeError if `maxChars` is not a positive number.
 */
export function fitFilesByDirectories(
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
  // The paths by the directory each is in, in the order of the list, and the
  // directories by their depth
  const atTop = new Set<string>()
  const pathsByDirectory = new Map<string, Set<string>>()
  const directoriesByDepth = new Map<number, string[]>()
  // Puts a path in its directory, and says whether it was not there yet
  const put = (path: string): boolean => {
    const directory = directoryOf(path)
    let siblings = directory === undefined ? atTop : pathsByDirectory.get(directory)
    if (directory !== undefined && siblings === undefined) {
      siblings = new Set()
      pathsByDirectory.set(directory, siblings)
      const depth = directory.split('/').length
      getOrCreate(directoriesByDepth, depth, () => {
        return []
      }).push(directory)
    }
    const isNew = !siblings!.has(path)
    siblings!.add(path)
    return isNew
  }
  files.forEach(put)
  // A directory that is replaced is a path of its parent, one level up: no
  // directory of the level it was on changes
  for (let depth = Math.max(...directoriesByDepth.keys()); chars > maxChars; depth--) {
    const directories = directoriesByDepth.get(depth)
    if (directories === undefined) {
      return undefined
    }
    const sizeOf = (directory: string) => {
      return pathsByDirectory.get(directory)!.size
    }
    for (const directory of directories.toSorted((a, b) => {
      return sizeOf(b) - sizeOf(a)
    })) {
      if (chars <= maxChars) {
        break
      }
      for (const path of pathsByDirectory.get(directory)!) {
        chars -= path.length + 3
      }
      pathsByDirectory.delete(directory)
      chars += put(directory) ? directory.length + 3 : 0
    }
  }
  return [
    ...atTop,
    ...[...pathsByDirectory.values()].flatMap((paths) => {
      return [...paths]
    }),
  ].sort()
}

// The directory a path is in, with a `/` at the end. Undefined for a path at
// the top.
function directoryOf(path: string): string | undefined {
  const at = path.lastIndexOf('/', path.length - 2)
  return at === -1 ? undefined : path.slice(0, at + 1)
}

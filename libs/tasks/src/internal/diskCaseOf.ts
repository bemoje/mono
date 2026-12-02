import fs from 'fs-extra'
import isCaseInsensitive from './isCaseInsensitive'
import pathFromRoot from './pathFromRoot'
import upath from 'upath'

/**
 * Gives a path as the lib keeps it (from the root, or absolute when outside it) in the case its folders and file have
 * on disk, so that one file is never kept under two keys. Where the file system of the root is case-sensitive, a path
 * is given as it is. A part of a path that is not on disk keeps the case it was given in. Each folder is listed once.
 */
export default function diskCaseOf(root: string): (file: string) => string {
  if (!isCaseInsensitive(root)) {
    return (file) => pathFromRoot(file, root)
  }
  const listings = new Map<string, Map<string, string> | undefined>()
  const namesIn = (folder: string) => {
    if (!listings.has(folder)) {
      let names: Map<string, string> | undefined
      try {
        names = new Map(fs.readdirSync(folder).map((name) => [name.toLowerCase(), name]))
      } catch {
        names = undefined
      }
      listings.set(folder, names)
    }
    return listings.get(folder)
  }
  return (file) => {
    const fromRoot = pathFromRoot(file, root)
    const isInside = !upath.isAbsolute(fromRoot)
    const top = isInside ? root : upath.parse(fromRoot).root
    const parts: string[] = []
    let folder = top
    for (const part of (isInside ? fromRoot : fromRoot.slice(top.length)).split('/').filter(Boolean)) {
      const name = namesIn(folder)?.get(part.toLowerCase()) ?? part
      parts.push(name)
      folder = upath.join(folder, name)
    }
    return isInside ? parts.join('/') : upath.join(top, ...parts)
  }
}

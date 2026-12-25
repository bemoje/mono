import fs from 'fs-extra'
import { isCaseInsensitive } from './isCaseInsensitive'
import { pathFromRoot } from './pathFromRoot'
import upath from 'upath'

/**
 * Gives a path as `pathFromRoot` does (from the root, or absolute when outside it) in the case its folders and file
 * have on disk, so that one file is never kept under two keys. Where the file system of the root is case-sensitive, a
 * path is given as it is. A part of a path that is not on disk keeps the case it was given in. Each folder is listed once,
 * and its own case is found once, for all the files in it.
 */
export function diskCaseOf(root: string): (file: string) => string {
  if (!isCaseInsensitive(root)) {
    return (file) => {
      return pathFromRoot(file, root)
    }
  }
  const listings = new Map<string, Map<string, string> | undefined>()
  const namesIn = (folder: string) => {
    if (!listings.has(folder)) {
      let names: Map<string, string> | undefined
      try {
        names = new Map(
          fs.readdirSync(folder).map((name) => {
            return [name.toLowerCase(), name]
          })
        )
      } catch {
        names = undefined
      }
      listings.set(folder, names)
    }
    return listings.get(folder)
  }
  // A folder below a top folder, as it was given, with its case on disk: '' is the top itself
  const folders = new Map<string, string>()
  const caseOf = (top: string, below: string, isFolder: boolean): string => {
    const key = `${top}\n${below}`
    const found = isFolder ? folders.get(key) : undefined
    if (found !== undefined || below === '') {
      return found ?? ''
    }
    const cut = below.lastIndexOf('/')
    const parent = caseOf(top, cut < 0 ? '' : below.slice(0, cut), true)
    const part = cut < 0 ? below : below.slice(cut + 1)
    // The top with one slash at its end: the top of a drive has it already, any other folder does not
    const name =
      namesIn(parent === '' ? top : `${top.replace(/\/?$/, '/')}${parent}`)?.get(part.toLowerCase()) ?? part
    const cased = parent === '' ? name : `${parent}/${name}`
    if (isFolder) {
      folders.set(key, cased)
    }
    return cased
  }
  return (file) => {
    const fromRoot = pathFromRoot(file, root)
    const isInside = !upath.isAbsolute(fromRoot)
    const top = isInside ? root : upath.parse(fromRoot).root
    const below = (isInside ? fromRoot : fromRoot.slice(top.length)).split('/').filter(Boolean).join('/')
    const cased = caseOf(top, below, false)
    return isInside ? cased : upath.join(top, cased)
  }
}

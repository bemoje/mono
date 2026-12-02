import fs from 'fs-extra'
import { memoize } from 'es-toolkit'
import pathe from 'pathe'
import upath from 'upath'
import { workspacePatternsOf } from '../internal/workspacePatternsOf'

/**
 * Get the root directory path of the monorepo: the closest directory, from the given one and up, whose package.json
 * has 'workspaces' patterns.
 *
 * @remarks Git is not asked. The package.json is what makes a directory the root, also where there is no checkout (an
 * unpacked archive, a container image) and where the monorepo is a folder of a larger checkout.
 *
 * @param fspath - Where to look from. Defaults to the current working directory, as it is at each call.
 * @throws {Error} If no directory, from the given one and up, has such a package.json.
 */
export const getRepoRootDirpath = memoize(
  (fspath: string = process.cwd()) =>
    (function recurse(dirpath: string): string {
      // TODO: upath --> pathe dependency swap.
      dirpath = upath.normalizeSafe(dirpath)
      const pkgpath = pathe.join(dirpath, 'package.json')
      if (fs.existsSync(pkgpath) && workspacePatternsOf(fs.readJsonSync(pkgpath, { throws: false })).length) {
        return dirpath
      }
      // TODO: upath --> pathe dependency swap.
      const parent = upath.dirname(dirpath)
      if (parent === dirpath) {
        throw new Error(`No package.json with "workspaces" in ${fspath} or in a directory above it.`)
      }
      return recurse(parent)
    })(fspath),
  // Without an argument the answer is that of the current working directory, so that is what it is remembered by
  { getCacheKey: (fspath: string = process.cwd()) => fspath }
)

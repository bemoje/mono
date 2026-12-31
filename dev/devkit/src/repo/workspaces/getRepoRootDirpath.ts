import { RepoRootNotFoundError } from './RepoRootNotFoundError'
import repo from '../../../../../repo.config.ts'
import fs from 'fs-extra'
import { memoize } from 'es-toolkit/function/memoize'
import upath from 'upath'
import { workspacePatternsOf } from './workspacePatternsOf'

/**
 * Get the root directory path of the monorepo: the closest directory, from the given one and up, whose package.json
 * has 'workspaces' patterns.
 *
 * @remarks Git is not asked. The package.json is what makes a directory the root, also where there is no checkout (an
 * unpacked archive, a container image) and where the monorepo is a directory of a larger checkout.
 *
 * @throws If no directory, from the given one and up, has such a package.json.
 */
export const getRepoRootDirpath = memoize(
  (
    /** Where to look from. Defaults to the current working directory, as it is at each call. */
    fspath: string = process.cwd()
  ) => {
    return (function recurse(dirpath: string): string {
      dirpath = upath.normalizeSafe(dirpath)
      const pkgpath = upath.joinSafe(dirpath, repo.root.packageJson)
      if (fs.existsSync(pkgpath) && workspacePatternsOf(fs.readJsonSync(pkgpath, { throws: false })).length) {
        return dirpath
      }
      const parent = upath.dirname(dirpath)
      if (parent === dirpath) {
        throw new RepoRootNotFoundError(
          `No ${repo.root.packageJson} with "workspaces" in ${fspath} or in a directory above it.`
        )
      }
      return recurse(parent)
    })(fspath)
  },
  // Without an argument the answer is that of the current working directory, so
  // that is what it is remembered by
  {
    getCacheKey: (fspath: string = process.cwd()) => {
      return fspath
    },
  }
)

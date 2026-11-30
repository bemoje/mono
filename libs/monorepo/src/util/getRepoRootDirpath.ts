import fs from 'fs-extra'
import { memoize } from 'es-toolkit'
import upath from 'upath'
import { spawnSync } from 'child_process'

/**
 * Get the root directory path of the monorepo by finding the package.json with workspaces configuration.
 */
export const getRepoRootDirpath = memoize((fspath: string = process.cwd()) =>
  (function recurse(dirpath: string) {
    dirpath = upath.normalizeSafe(dirpath)
    const pkgpath = upath.joinSafe(dirpath, 'package.json')
    if (fs.existsSync(pkgpath) && !!fs.readJsonSync(pkgpath, { throws: false })?.workspaces?.join('')) {
      return dirpath
    }
    const parent = upath.dirname(dirpath)
    if (parent === dirpath) {
      throw new Error(`Could not find repo root from current dir: ${fspath}`)
    }
    return recurse(parent)
  })(fspath)
)

// /**
//  * Get the root directory path of the git repository containing the specified folder.
//  */
// export const getRepoRootDirpath2 = memoize((rootFolder: string = process.cwd()) => {
//   /** How much git may print of the status of a working tree: far more than any real one. */
//   const LARGEST_GIT_OUTPUT_BYTES = 512 * 1024 * 1024

//   const runGit = (gitArguments: readonly string[]) =>
//     spawnSync('git', gitArguments, { cwd: rootFolder, maxBuffer: LARGEST_GIT_OUTPUT_BYTES, windowsHide: true })
//   const topLevel = runGit(['rev-parse', '--show-toplevel'])
//   if (topLevel.error) {
//     return { whyUnavailable: `git could not be started (${topLevel.error.message}), so the repository is unseen` }
//   }
//   if (topLevel.status !== 0) {
//     return { whyUnavailable: `${rootFolder} is not in a git checkout` }
//   }
// }, {})

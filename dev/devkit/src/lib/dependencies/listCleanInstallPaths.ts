import repo from '../../../../../repo.config.ts'
import type { PackageManager } from '../../repo/packages/PackageManager'
import { getWorkspaces } from '../../repo/workspaces/getWorkspaces'
import { glob } from 'glob'
import upath from 'upath'

/**
 * What a clean install removes that is there, sorted: the lock file, the node_modules directory of the repo and of every
 * workspace, the finished builds and the coverage report, the dist directory that a failed build left in a
 * workspace, and the caches.
 */
export async function listCleanInstallPaths(packageManager: Pick<PackageManager, 'lockfile'>): Promise<string[]> {
  const workspaces = getWorkspaces()
  const paths = await glob([
    packageManager.lockfile,
    repo.root.nodeModules,
    // A package manager puts a package here when a workspace asks for another
    // version of it than the root has
    ...workspaces.map((workspace) => {
      return upath.join(workspace.path, repo.root.nodeModules)
    }),
    repo.root.dist,
    // Where a build is made and checked, and left when it failed
    ...workspaces.map((workspace) => {
      return workspace.buildDir
    }),
    repo.root.cache,
  ])
  return paths
    .map((path) => {
      return upath.normalize(path)
    })
    .sort()
}

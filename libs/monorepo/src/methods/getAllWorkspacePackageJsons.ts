import fs from 'fs-extra'
import { getAllWorkspacePackageJsonPaths } from './getAllWorkspacePackageJsonPaths'
import { getRepoRootDirpath } from '../util/getRepoRootDirpath'
import upath from 'upath'

/**
 * Gets all workspace package.json contents.
 */
export async function getAllWorkspacePackageJsons() {
  const root = getRepoRootDirpath()
  const paths = await getAllWorkspacePackageJsonPaths()
  return paths.map((p) => fs.readJsonSync(upath.join(root, p)))
}

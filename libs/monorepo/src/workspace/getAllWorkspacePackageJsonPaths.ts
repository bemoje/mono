import { getWorkspaceDirpaths } from '../util/getWorkspaceDirpaths'
import upath from 'upath'

/**
 * Gets all workspace package.json file paths, relative to the repo root: those of `getWorkspaceDirpaths`.
 */
export async function getAllWorkspacePackageJsonPaths(): Promise<string[]> {
  return getWorkspaceDirpaths().map((dirpath) => upath.join(dirpath, 'package.json'))
}

import type { Workspace } from './Workspace'
import { getRepoRootDirpath } from '../util/getRepoRootDirpath'
import { getWorkspaceDirpaths } from '../util/getWorkspaceDirpaths'
import { readWorkspace } from './readWorkspace'

/**
 * Reads every workspace matched by the 'workspaces' patterns of the root package.json (`getWorkspaceDirpaths`), sorted
 * by path. The repo root itself is not included.
 *
 * @param root - The repo root. Defaults to the root of the repo that contains the current working directory.
 */
export function getWorkspaces(root: string = getRepoRootDirpath()): Workspace[] {
  return getWorkspaceDirpaths(root).map((dirpath) => readWorkspace(dirpath, root))
}

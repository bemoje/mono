import type { Workspace } from './types/Workspace'
import { getRepoRootDirpath } from './getRepoRootDirpath'
import { getWorkspaceDirpaths } from './getWorkspaceDirpaths'
import { readWorkspace } from './readWorkspace'

/**
 * Reads every workspace matched by the 'workspaces' patterns of the root package.json (`getWorkspaceDirpaths`), sorted
 * by path. The repo root is not one of them (a pattern that names it is left out), and neither is a folder whose
 * package.json has no name (`readWorkspace`): `getWorkspaceProblems` names both.
 *
 * @param root - The repo root. Defaults to the root of the repo that contains the current working directory.
 */
export function getWorkspaces(root: string = getRepoRootDirpath()): Workspace[] {
  return getWorkspaceDirpaths(root).flatMap((dirpath) => readWorkspace(dirpath, root) ?? [])
}

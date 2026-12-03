import type { Workspace } from './types/Workspace'
import { getRepoRootDirpath } from './getRepoRootDirpath'
import { getWorkspaceKind } from './getWorkspaceKind'
import { getWorkspaces } from './getWorkspaces'

/**
 * The workspaces in the 'libs' folder of the repo, sorted by path. A folder there without a package.json is not a
 * workspace and is left out.
 *
 * @param root - The repo root. Defaults to the root of the repo that contains the current working directory.
 */
export function getLibWorkspaces(root: string = getRepoRootDirpath()): Workspace[] {
  return getWorkspaces(root).filter((workspace) => getWorkspaceKind(workspace) === 'lib')
}

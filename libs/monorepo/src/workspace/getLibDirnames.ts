import { getLibWorkspaces } from './getLibWorkspaces'
import { getRepoRootDirpath } from '../util/getRepoRootDirpath'
import upath from 'upath'

/**
 * The directory name of every workspace in the 'libs' folder of the repo, e.g. 'string' for libs/string.
 * A folder in 'libs' without a package.json is not a workspace and is left out.
 *
 * @param root - The repo root. Defaults to the root of the repo that contains the current working directory.
 */
export function getLibDirnames(root: string = getRepoRootDirpath()): string[] {
  return getLibWorkspaces(root).map((workspace) => upath.basename(workspace.path))
}

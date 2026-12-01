import { getWorkspaces } from '@bemoje/monorepo/getWorkspaces'
import upath from 'upath'

/**
 * The directory name of every workspace in the 'libs' folder of the repo, e.g. 'string' for libs/string.
 * A folder in 'libs' without a package.json is not a workspace and is left out.
 */
export function getLibDirnames(): string[] {
  return getWorkspaces()
    .filter((workspace) => workspace.origin === 'libs')
    .map((workspace) => upath.basename(workspace.path))
}

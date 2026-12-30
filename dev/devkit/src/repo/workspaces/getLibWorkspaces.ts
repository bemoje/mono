import type { Workspace } from './Workspace'
import { getWorkspaces } from './getWorkspaces'

/**
 * The workspaces in the 'libs' directory of the repo, sorted by path. A directory there without a package.json is not a
 * workspace and is left out.
 */
export function getLibWorkspaces(): Workspace[] {
  return getWorkspaces().filter((workspace) => {
    return workspace.kind === 'lib'
  })
}

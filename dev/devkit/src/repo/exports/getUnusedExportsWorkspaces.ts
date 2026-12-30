import { IsPlayground } from '../workspaces/IsPlayground'
import type { Workspace } from '../workspaces/Workspace'
import { getWorkspaces } from '../workspaces/getWorkspaces'

/**
 * The workspaces that unused exports are reported on: each lib, app and dev workspace but the playground, as the repo
 * config tags it.
 */
export function getUnusedExportsWorkspaces(): Workspace[] {
  const isPlayground = IsPlayground()
  return getWorkspaces().filter((workspace) => {
    return workspace.kind !== undefined && !isPlayground(workspace)
  })
}

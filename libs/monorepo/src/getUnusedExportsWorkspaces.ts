import { IsPlayground } from './internal/IsPlayground'
import type { Workspace } from './Workspace'
import { getWorkspaces } from './getWorkspaces'

/** The workspaces that `getUnusedExports` reports on: every lib and every app but the playground (`playground` of repo.config.ts). */
export function getUnusedExportsWorkspaces(): Workspace[] {
  const isPlayground = IsPlayground()
  return getWorkspaces().filter((workspace) => {
    return (workspace.kind === 'lib' || workspace.kind === 'app') && !isPlayground(workspace)
  })
}

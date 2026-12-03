import type { Workspace } from './types/Workspace'
import { WorkspaceFolder } from './WorkspaceFolder'
import upath from 'upath'

/**
 * The folder where the build of a workspace is made and checked: the dist folder in the workspace's own folder. A build
 * that passed is moved from there to .dist (`getWorkspaceDistDirpath`, `moveWorkspaceBuild`); one that failed stays.
 */
export function getWorkspaceBuildDirpath(workspace: Pick<Workspace, 'path'>): string {
  return upath.joinSafe(workspace.path, WorkspaceFolder.build)
}

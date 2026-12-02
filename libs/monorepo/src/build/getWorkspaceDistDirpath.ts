import type { Workspace } from '../workspace/Workspace'
import pathe from 'pathe'

/**
 * The folder that holds the finished build of a workspace: `.dist/<relativePath>` in the repo root, such as
 * `.dist/libs/string`. A build is made and checked in the workspace's own dist folder, and moved here when it passed.
 */
export function getWorkspaceDistDirpath(rootDirpath: string, workspace: Pick<Workspace, 'relativePath'>): string {
  return pathe.join(rootDirpath, '.dist', workspace.relativePath)
}

import type { Workspace } from './types/Workspace'
import { WorkspaceEntryFile } from './WorkspaceEntryFile'
import { getWorkspaceKind } from './getWorkspaceKind'
import { getWorkspaceSrcDirpath } from './getWorkspaceSrcDirpath'
import upath from 'upath'

/**
 * The file that everything of a workspace is reached from, as a path from the repo root: src/main.ts for an app,
 * src/index.ts for a lib or any other workspace (`getWorkspaceSrcDirpath`, `WorkspaceEntryFile`).
 */
export function getWorkspaceEntryPoint(workspace: Workspace): string {
  return upath.join(
    getWorkspaceSrcDirpath(workspace, 'root'),
    getWorkspaceKind(workspace) === 'app' ? WorkspaceEntryFile.app : WorkspaceEntryFile.lib
  )
}

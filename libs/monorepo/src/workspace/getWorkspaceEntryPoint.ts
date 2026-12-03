import type { Workspace } from './Workspace'
import { getWorkspaceKind } from './getWorkspaceKind'
import { getWorkspaceSrcDirpath } from './getWorkspaceSrcDirpath'
import upath from 'upath'

/**
 * The file that everything of a workspace is reached from, as a path from the repo root: src/main.ts for an app,
 * src/index.ts for a lib or any other workspace (`getWorkspaceSrcDirpath`).
 */
export function getWorkspaceEntryPoint(workspace: Workspace): string {
  return upath.join(
    getWorkspaceSrcDirpath(workspace, 'root'),
    getWorkspaceKind(workspace) === 'app' ? 'main.ts' : 'index.ts'
  )
}

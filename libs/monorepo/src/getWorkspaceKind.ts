import type { Workspace } from './types/Workspace'
import { WorkspaceKind } from './WorkspaceKind'
import upath from 'upath'

/**
 * Whether a workspace is a lib or an app (`WorkspaceKind`): one directly in the libs/ or apps/ folder of the repo
 * root. Undefined for any other workspace.
 *
 * It goes by the path from the repo root, not by `origin`: the origin of a workspace in the repo root (`scripts`) is
 * the name of the root's own folder, which could be 'libs' or 'apps' too.
 */
export function getWorkspaceKind(workspace: Pick<Workspace, 'relativePath'>): WorkspaceKind | undefined {
  const folder = upath.dirname(upath.normalize(workspace.relativePath))
  return (Object.keys(WorkspaceKind) as WorkspaceKind[]).find((kind) => WorkspaceKind[kind] === folder)
}

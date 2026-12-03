import type { Workspace } from './Workspace'
import { getWorkspaces } from './getWorkspaces'
import { normalizeWorkspacePath } from './internal/normalizeWorkspacePath'
import upath from 'upath'

/**
 * The workspace that a file or folder is in, its own folder included. When one workspace is nested in another, the
 * innermost one: the one with the longest path.
 *
 * @param fspath - A path from the repo root, or absolute.
 */
export function findWorkspaceContaining(
  fspath: string,
  workspaces: Workspace[] = getWorkspaces()
): Workspace | undefined {
  const query = normalizeWorkspacePath(fspath)
  let found: Workspace | undefined
  for (const ws of workspaces) {
    const path = upath.isAbsolute(query) ? upath.relative(ws.root, query) : query
    if ((path === ws.path || path.startsWith(`${ws.path}/`)) && ws.path.length > (found?.path.length ?? -1)) {
      found = ws
    }
  }
  return found
}

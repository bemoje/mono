import type { Workspace } from './types/Workspace'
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
  const path = normalizeWorkspacePath(fspath)
  const isAbsolute = upath.isAbsolute(path)
  let found: Workspace | undefined
  for (const ws of workspaces) {
    const dir = isAbsolute ? ws.path : ws.relativePath
    if (
      (path === dir || path.startsWith(`${dir}/`)) &&
      ws.relativePath.length > (found?.relativePath.length ?? -1)
    ) {
      found = ws
    }
  }
  return found
}

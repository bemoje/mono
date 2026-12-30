import type { Workspace } from './Workspace'
import { normalizeWorkspacePath } from './normalizeWorkspacePath'
import upath from 'upath'

/** The workspace among `workspaces` that a file or directory is in (its own directory included): the one with the longest path. */
export function findInnermostWorkspace(fspath: string, workspaces: readonly Workspace[]): Workspace | undefined {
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

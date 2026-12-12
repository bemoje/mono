import type { Workspace } from './Workspace'
import { getWorkspaces } from './getWorkspaces'
import { normalizeWorkspacePath } from './internal/normalizeWorkspacePath'
import upath from 'upath'

/**
 * Finds a workspace by its package name, its directory name or its path, relative to the repo root or absolute. For
 * the workspace that a file is in, see `findWorkspaceContaining`; for the one that an import names,
 * `findImportedWorkspace`.
 *
 * @example
 * ```ts
 * findWorkspace('@bemoje/string') // by package name
 * findWorkspace('string') // by directory name
 * findWorkspace('libs/string') // by path relative to the repo root
 * findWorkspace('C:/repo/libs/string') // by absolute path
 * ```
 */
export function findWorkspace(query: string, workspaces: Workspace[] = getWorkspaces()): Workspace | undefined {
  // 'libs/string/', '.\libs\string\' and 'string/' are paths like any other
  const normalized = normalizeWorkspacePath(query)
  return (
    workspaces.find((ws) => {
      return ws.name === query
    }) ??
    workspaces.find((ws) => {
      return (upath.isAbsolute(normalized) ? upath.relative(ws.root, normalized) : normalized) === ws.path
    }) ??
    workspaces.find((ws) => {
      return upath.basename(ws.path) === normalized
    })
  )
}

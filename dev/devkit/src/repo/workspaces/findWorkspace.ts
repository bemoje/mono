import type { Workspace } from './Workspace'
import { getWorkspaces } from './getWorkspaces'
import { normalizeWorkspacePath } from './normalizeWorkspacePath'
import upath from 'upath'

/**
 * Finds a workspace by its package name, its directory name or its path, relative to the repo root or absolute. Not
 * by a file that is in it, nor by the specifier of an import.
 */
export function findWorkspace(query: string): Workspace | undefined {
  // With a slash at its end or with backslashes, a path is one like any other
  const normalized = normalizeWorkspacePath(query)
  const workspaces = getWorkspaces()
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

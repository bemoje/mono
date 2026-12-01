import type { Workspace } from './Workspace'
import { getWorkspaces } from './getWorkspaces'
import upath from 'upath'

/**
 * Finds a workspace by its package name, its directory name or its path relative to the repo root.
 *
 * @example
 * ```ts
 * findWorkspace('@bemoje/string') // by package name
 * findWorkspace('string') // by directory name
 * findWorkspace('libs/string') // by path relative to the repo root
 * ```
 */
export function findWorkspace(query: string, workspaces: Workspace[] = getWorkspaces()): Workspace | undefined {
  return (
    workspaces.find((ws) => ws.name === query) ??
    workspaces.find((ws) => ws.relativePath === upath.normalize(query)) ??
    workspaces.find((ws) => upath.basename(ws.path) === query)
  )
}

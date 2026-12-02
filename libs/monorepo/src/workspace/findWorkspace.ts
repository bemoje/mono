import type { Workspace } from './Workspace'
import { getWorkspaces } from './getWorkspaces'
import pathe from 'pathe'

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
  // 'libs/string/', '.\libs\string\' and 'string/' are paths like any other
  const path = pathe.normalize(query).replace(/\/+$/, '')
  return (
    workspaces.find((ws) => ws.name === query) ??
    workspaces.find((ws) => ws.relativePath === path) ??
    workspaces.find((ws) => pathe.basename(ws.path) === path)
  )
}

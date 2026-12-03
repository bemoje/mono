import type { Workspace } from './types/Workspace'
import { findWorkspace } from './findWorkspace'

/**
 * Lets a workspace be named by its directory name or its path from the repo root: 'string' and 'libs/string' become
 * '@bemoje/string'. Anything else (a package name, a glob) is returned as it is.
 */
export function toWorkspaceName(name: string, workspaces: Workspace[]): string {
  return findWorkspace(name, workspaces)?.name ?? name
}

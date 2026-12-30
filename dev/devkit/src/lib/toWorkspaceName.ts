import { findWorkspace } from '../repo/workspaces/findWorkspace'

/**
 * Lets a workspace be named by its directory name or its path from the repo root: 'string' and the same under its directory
 * of libs become '@bemoje/string'. Anything else (a package name, a glob) is returned as it is.
 */
export function toWorkspaceName(name: string): string {
  return findWorkspace(name)?.name ?? name
}

import { findWorkspace } from '@mono/monorepo/findWorkspace'
import { getWorkspaces } from '@mono/monorepo/getWorkspaces'

const workspaces = getWorkspaces()

/**
 * Lets a workspace be referred to by its directory name or by its path from the repo root: 'string' and
 * 'libs/string' become '@mono/string'. Anything else (a package name, a glob) is returned as is.
 */
export function toWorkspaceName(name: string): string {
  return findWorkspace(name, workspaces)?.name ?? name
}

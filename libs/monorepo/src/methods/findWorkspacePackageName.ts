import { findWorkspace } from '../workspace/findWorkspace'

/**
 * Finds the full package name for a workspace given a partial name: its package name, its directory name or its path
 * from the repo root.
 */
export async function findWorkspacePackageName(name: string): Promise<string | undefined> {
  return findWorkspace(name)?.name
}

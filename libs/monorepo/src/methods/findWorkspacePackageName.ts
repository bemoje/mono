import { findWorkspace } from '../workspace/findWorkspace'

/**
 * Finds the full package name for a workspace given a partial name: its package name, its directory name or its path
 * from the repo root.
 *
 * @deprecated Use `findWorkspace(name)?.name`, which is all this does, and not async. To be removed in the next major
 * version.
 */
export async function findWorkspacePackageName(name: string): Promise<string | undefined> {
  return findWorkspace(name)?.name
}

import { getWorkspaces } from '../workspace/getWorkspaces'

/**
 * Gets all workspace package names: those of `getWorkspaces`.
 */
export async function getAllWorkspacePackageNames(): Promise<string[]> {
  return getWorkspaces().map((workspace) => workspace.name)
}

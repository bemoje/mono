import { getWorkspaces } from '../workspace/getWorkspaces'

/**
 * Returns an array of all workspace directory paths, relative to the repo root, sorted: those of `getWorkspaces`.
 */
export async function getAllWorkspacePaths(): Promise<string[]> {
  return getWorkspaces().map((workspace) => workspace.relativePath)
}

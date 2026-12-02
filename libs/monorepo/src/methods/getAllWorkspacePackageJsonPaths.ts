import { getAllWorkspacePaths } from './getAllWorkspacePaths'
import pathe from 'pathe'

/**
 * Gets all workspace package.json file paths, relative to the repo root.
 */
export async function getAllWorkspacePackageJsonPaths(): Promise<string[]> {
  const paths = await getAllWorkspacePaths()
  return paths.map((p) => pathe.join(p, 'package.json'))
}

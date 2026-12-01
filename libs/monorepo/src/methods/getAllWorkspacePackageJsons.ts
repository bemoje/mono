import { getWorkspaces } from '../workspace/getWorkspaces'

/**
 * Gets all workspace package.json contents: those of `getWorkspaces`.
 */
// The type it always had: what fs-extra's readJsonSync gives
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function getAllWorkspacePackageJsons(): Promise<any[]> {
  return getWorkspaces().map((workspace) => workspace.packageJson)
}

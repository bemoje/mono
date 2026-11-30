import { getRootPackageJson } from './getRootPackageJson'
import { glob } from 'glob'
import upath from 'upath'

/**
 * Returns an array of all workspace directory paths.
 */
export async function getAllWorkspacePaths(): Promise<string[]> {
  const pkg = await getRootPackageJson()
  return (
    await Promise.all(pkg.workspaces.filter((ws: string) => ws !== '.').map((pattern: string) => glob(pattern)))
  )
    .flat()

    .map((fp) => upath.normalizeSafe(fp))
}

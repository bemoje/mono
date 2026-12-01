import { getRepoRootDirpath } from '../util/getRepoRootDirpath'
import { getRootPackageJson } from './getRootPackageJson'
import { glob } from 'glob'
import upath from 'upath'
import { workspacePatternsOf } from '../internal/workspacePatternsOf'

/**
 * Returns an array of all workspace directory paths, relative to the repo root.
 */
export async function getAllWorkspacePaths(): Promise<string[]> {
  const cwd = getRepoRootDirpath()
  const patterns = workspacePatternsOf(await getRootPackageJson()).filter((pattern) => pattern !== '.')
  return (await Promise.all(patterns.map((pattern) => glob(pattern, { cwd }))))
    .flat()

    .map((fp) => upath.normalizeSafe(fp))
}

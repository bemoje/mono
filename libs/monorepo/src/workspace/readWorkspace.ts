import type { PackageJson } from '@bemoje/types/PackageJson'
import type { Workspace } from './Workspace'
import fs from 'fs-extra'
import { getRepoRootDirpath } from '../util/getRepoRootDirpath'
import pathe from 'pathe'

/**
 * Reads the package.json of a workspace directory and returns the workspace as plain data.
 *
 * @param dirpath - The workspace directory. A relative path is resolved against the repo root.
 * @param root - The repo root. Defaults to the root of the repo that contains the current working directory.
 */
export function readWorkspace(dirpath: string, root: string = getRepoRootDirpath()): Workspace {
  const path = pathe.resolve(root, dirpath)
  const packageJsonPath = pathe.join(path, 'package.json')
  const packageJson = fs.readJsonSync(packageJsonPath) as PackageJson
  if (!packageJson.name) {
    throw new Error(`Workspace package.json missing 'name' field: ${packageJsonPath}`)
  }
  return {
    name: packageJson.name,
    path,
    relativePath: pathe.relative(pathe.resolve(root), path),
    origin: pathe.basename(pathe.dirname(path)),
    packageJson,
  }
}

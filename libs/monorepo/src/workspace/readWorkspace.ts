import type { PackageJson } from '@bemoje/types/PackageJson'
import type { Workspace } from './Workspace'
import fs from 'fs-extra'
import { getRepoRootDirpath } from '../util/getRepoRootDirpath'
import upath from 'upath'

/**
 * Reads the package.json of a workspace directory and returns the workspace as plain data.
 *
 * @param dirpath - The workspace directory. A relative path is resolved against the repo root.
 * @param root - The repo root. Defaults to the root of the repo that contains the current working directory.
 */
export function readWorkspace(dirpath: string, root: string = getRepoRootDirpath()): Workspace {
  const path = upath.resolve(root, dirpath)
  const packageJsonPath = upath.join(path, 'package.json')
  const packageJson = fs.readJsonSync(packageJsonPath) as PackageJson
  if (!packageJson.name) {
    throw new Error(`Workspace package.json missing 'name' field: ${packageJsonPath}`)
  }
  return {
    name: packageJson.name,
    path,
    relativePath: upath.relative(upath.resolve(root), path),
    origin: upath.basename(upath.dirname(path)),
    packageJson,
  }
}

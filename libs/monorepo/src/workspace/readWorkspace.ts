import { BuiltPackageFile } from '../build/BuiltPackageFile'
import type { Workspace } from './Workspace'
import type { WorkspacePackageJson } from './WorkspacePackageJson'
import fs from 'fs-extra'
import { getRepoRootDirpath } from '../repo/getRepoRootDirpath'
import upath from 'upath'

/**
 * Reads the package.json of a workspace directory and returns the workspace as plain data.
 *
 * It never throws for what the package.json says. One without a name gives no workspace: the folder is left out by
 * `getWorkspaces`, and `getWorkspaceProblems` names it.
 *
 * @param dirpath - The workspace directory. A relative path is resolved against the repo root.
 * @param root - The repo root. Defaults to the root of the repo that contains the current working directory.
 * @returns Undefined when its package.json has no name.
 */
export function readWorkspace(dirpath: string, root: string = getRepoRootDirpath()): Workspace | undefined {
  const path = upath.resolve(root, dirpath)
  // Its devkit settings are checked where they are read (`DevkitSettings`)
  const packageJson = fs.readJsonSync(upath.join(path, BuiltPackageFile.packageJson)) as WorkspacePackageJson
  if (!packageJson.name) {
    return undefined
  }
  return {
    name: packageJson.name,
    path,
    relativePath: upath.relative(upath.resolve(root), path),
    origin: upath.basename(upath.dirname(path)),
    packageJson,
  }
}

import type { PackageJson } from '@bemoje/types/PackageJson'
import fs from 'fs-extra'
import { getRepoRootDirpath } from './getRepoRootDirpath'
import { globSync } from 'glob'
import upath from 'upath'
import { workspacePatternsOf } from '../internal/workspacePatternsOf'

/**
 * Where the workspaces of the repo are: the folders that the 'workspaces' patterns of the root package.json match and
 * that have a package.json, as paths from the repo root, sorted. The repo root itself is not included. `getWorkspaces`
 * reads each of them.
 *
 * @param root - The repo root. Defaults to the root of the repo that contains the current working directory.
 * @throws {Error} If the root package.json has no 'workspaces' field.
 */
export function getWorkspaceDirpaths(root: string = getRepoRootDirpath()): string[] {
  const packageJsonPath = upath.join(root, 'package.json')
  const packageJson = fs.readJsonSync(packageJsonPath) as PackageJson
  if (!packageJson.workspaces) {
    throw new Error(`Root package.json missing 'workspaces' field: ${packageJsonPath}`)
  }
  return workspacePatternsOf(packageJson)
    .filter((pattern) => pattern !== '.')
    .flatMap((pattern) => globSync(pattern, { cwd: root, posix: true }))
    .filter((dirpath) => fs.existsSync(upath.join(root, dirpath, 'package.json')))
    .sort()
}

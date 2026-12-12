import { BuiltPackageFile } from './BuiltPackageFile'
import type { PackageJson } from '@bemoje/types/PackageJson'
import { RepoRootFile } from './RepoRootFile'
import fs from 'fs-extra'
import { getRepoRootDirpath } from './getRepoRootDirpath'
import { globSync } from 'glob'
import { isRepoRootPath } from './internal/isRepoRootPath'
import upath from 'upath'
import { workspacePatternsOf } from './internal/workspacePatternsOf'

/**
 * Where the workspaces of the repo are: the folders that the 'workspaces' patterns of the root package.json match and
 * that have a package.json, as paths from the repo root, sorted. `getWorkspaces` reads each of them. The repo root is
 * the repo, not one of its workspaces: what a pattern matches of it is left out, and `getWorkspaceProblems`
 * names that pattern (yarn makes the root a workspace by itself, so it changes nothing for yarn).
 *
 * @param root - The repo root. Defaults to the root of the repo that contains the current working directory.
 * @throws {Error} If the root package.json has no 'workspaces' field: then there is no repo to go on with.
 */
export function getWorkspaceDirpaths(root: string = getRepoRootDirpath()): string[] {
  const packageJsonPath = upath.join(root, RepoRootFile.packageJson)
  const packageJson = fs.readJsonSync(packageJsonPath) as PackageJson
  if (!packageJson.workspaces) {
    throw new Error(`Root package.json missing 'workspaces' field: ${packageJsonPath}`)
  }
  return workspacePatternsOf(packageJson)
    .flatMap((pattern) => {
      return globSync(pattern, { cwd: root, posix: true })
    })
    .filter((dirpath) => {
      return !isRepoRootPath(dirpath) && fs.existsSync(upath.join(root, dirpath, BuiltPackageFile.packageJson))
    })
    .sort()
}

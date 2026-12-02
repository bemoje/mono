import type { PackageJson } from '@bemoje/types/PackageJson'
import type { Workspace } from './Workspace'
import fs from 'fs-extra'
import { getRepoRootDirpath } from '../util/getRepoRootDirpath'
import { globSync } from 'glob'
import { readWorkspace } from './readWorkspace'
import upath from 'upath'
import { workspacePatternsOf } from '../internal/workspacePatternsOf'

/**
 * Reads every workspace matched by the 'workspaces' patterns of the root package.json.
 * The repo root itself is not included.
 *
 * @param root - The repo root. Defaults to the root of the repo that contains the current working directory.
 */
export function getWorkspaces(root: string = getRepoRootDirpath()): Workspace[] {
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
    .map((dirpath) => readWorkspace(dirpath, root))
}

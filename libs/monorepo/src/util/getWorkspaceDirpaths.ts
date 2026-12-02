import type { PackageJson } from '@bemoje/types/PackageJson'
import fs from 'fs-extra'
import { getRepoRootDirpath } from './getRepoRootDirpath'
import { globSync } from 'glob'
import path from 'upath'
import { workspacePatternsOf } from '../internal/workspacePatternsOf'

/**
 * Get all workspace directory paths by reading the workspace patterns from the root package.json.
 * The paths are relative to the repo root.
 */
export function getWorkspaceDirpaths(): string[] {
  const rootDirpath = getRepoRootDirpath()
  const pkg = fs.readJsonSync(path.joinSafe(rootDirpath, 'package.json')) as PackageJson
  if (!pkg.workspaces) {
    throw new Error(`No workspaces found in package.json at ${rootDirpath}`)
  }
  return workspacePatternsOf(pkg)
    .filter((ws) => ws !== '.')
    .flatMap((workspace: string) => globSync(workspace, { cwd: rootDirpath }))
    .map(path.normalizeSafe)
}

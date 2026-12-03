import { BuiltPackageFile } from '../build/BuiltPackageFile'
import type { Workspace } from './Workspace'
import upath from 'upath'

/**
 * The package.json of a workspace. Absolute by default, or with `from` 'root' as a path from the repo root
 * ('libs/string/package.json').
 */
export function getWorkspacePackageJsonPath(
  workspace: Pick<Workspace, 'path' | 'relativePath'>,
  from: 'absolute' | 'root' = 'absolute'
): string {
  return upath.join(from === 'root' ? workspace.relativePath : workspace.path, BuiltPackageFile.packageJson)
}

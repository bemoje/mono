import type { FileImport } from './getFileImports'
import type { Workspace } from '../workspace/Workspace'
import { getFileImports } from './getFileImports'
import { getWorkspaceSourceFiles } from '../workspace/getWorkspaceSourceFiles'
import { getWorkspaces } from '../workspace/getWorkspaces'

/**
 * Parses the import statements of every source file in the given workspaces.
 *
 * @param workspaces - Defaults to all workspaces of the repo that contains the current working directory.
 */
export function getAllImports(workspaces: Workspace[] = getWorkspaces()): FileImport[] {
  return workspaces.flatMap((ws) => getWorkspaceSourceFiles(ws).flatMap((filepath) => getFileImports(filepath)))
}

import type { Workspace } from './Workspace'
import { getWorkspaceFiles } from './getWorkspaceFiles'
import { isSourceFile } from '../extname/isSourceFile'

/**
 * Lists the absolute paths of the source files of a workspace: the TypeScript files in its 'src' directory that
 * have no semantic extname prefix. So no test files, example files, declaration files etc.
 */
export function getWorkspaceSourceFiles(workspace: Workspace): string[] {
  return getWorkspaceFiles(workspace).filter((filepath) => isSourceFile(filepath))
}

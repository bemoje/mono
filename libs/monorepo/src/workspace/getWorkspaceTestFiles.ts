import type { Workspace } from './Workspace'
import { getWorkspaceFiles } from './getWorkspaceFiles'
import { isTestFile } from '../util/isTestFile'

/**
 * Lists the absolute paths of the test files (*.test.* and *.spec.*, `isTestFile`) in the 'src' directory of a workspace.
 */
export function getWorkspaceTestFiles(workspace: Workspace): string[] {
  return getWorkspaceFiles(workspace).filter((filepath) => isTestFile(filepath))
}

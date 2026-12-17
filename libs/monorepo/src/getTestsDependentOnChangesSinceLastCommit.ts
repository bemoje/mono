import type { TestSelectionOptions } from './types/TestSelectionOptions'
import { getChangedFilesSinceLastCommit } from './getChangedFilesSinceLastCommit'
import { getRepoRootDirpath } from './getRepoRootDirpath'
import { getTestsDependentOnFilesOfRepo } from './internal/getTestsDependentOnFilesOfRepo'

/** The tests to run for the changes since the last commit (`getChangedFilesSinceLastCommit`, `getTestsDependentOnFiles`). */
export async function getTestsDependentOnChangesSinceLastCommit(
  options: TestSelectionOptions = {}
): Promise<string[]> {
  const { root = getRepoRootDirpath() } = options
  const files = await getChangedFilesSinceLastCommit(root)
  return await getTestsDependentOnFilesOfRepo(files, { ...options, root })
}

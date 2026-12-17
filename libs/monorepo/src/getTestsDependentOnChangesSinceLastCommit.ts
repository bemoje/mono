import type { TestSelectionOptions } from './types/TestSelectionOptions'
import { getChangedFilesSinceLastCommit } from './getChangedFilesSinceLastCommit'
import { getTestsDependentOnFilesOfRepo } from './internal/getTestsDependentOnFilesOfRepo'

/** The tests to run for the changes since the last commit (`getChangedFilesSinceLastCommit`, `getTestsDependentOnFiles`). */
export async function getTestsDependentOnChangesSinceLastCommit(
  options: TestSelectionOptions = {}
): Promise<string[]> {
  const files = await getChangedFilesSinceLastCommit()
  return await getTestsDependentOnFilesOfRepo(files, options)
}

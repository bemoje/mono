import type { TestSelectionOptions } from './TestSelectionOptions'
import { getChangedFilesSinceBaseCommit } from './getChangedFilesSinceBaseCommit'
import { getTestsDependentOnFilesOfRepo } from './getTestsDependentOnFilesOfRepo'

/**
 * The tests to run for the changes since the base commit (`getChangedFilesSinceBaseCommit`, `getTestsDependentOnFiles`).
 *
 * @returns `undefined` when there is no base commit.
 */
export async function getTestsDependentOnChangesSinceBaseCommit(
  options: TestSelectionOptions = {}
): Promise<string[] | undefined> {
  const files = await getChangedFilesSinceBaseCommit()
  return files ? await getTestsDependentOnFilesOfRepo(files, options) : undefined
}

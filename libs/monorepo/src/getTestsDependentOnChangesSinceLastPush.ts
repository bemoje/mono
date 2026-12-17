import type { TestSelectionOptions } from './types/TestSelectionOptions'
import { getChangedFilesSinceLastPush } from './getChangedFilesSinceLastPush'
import { getTestsDependentOnFilesOfRepo } from './internal/getTestsDependentOnFilesOfRepo'

/**
 * The tests to run for the changes since the last push (`getChangedFilesSinceLastPush`, `getTestsDependentOnFiles`).
 *
 * @returns `undefined` when the branch has no upstream.
 */
export async function getTestsDependentOnChangesSinceLastPush(
  options: TestSelectionOptions = {}
): Promise<string[] | undefined> {
  const files = await getChangedFilesSinceLastPush()
  return files ? await getTestsDependentOnFilesOfRepo(files, options) : undefined
}

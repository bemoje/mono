import type { TestSelectionOptions } from './TestSelectionOptions'
import { getChangedFilesSinceLastPush } from './getChangedFilesSinceLastPush'
import { getTestsDependentOnFilesOfRepo } from './getTestsDependentOnFilesOfRepo'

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

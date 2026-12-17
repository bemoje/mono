import type { TestSelectionOptions } from './types/TestSelectionOptions'
import { getChangedFilesSinceLastPush } from './getChangedFilesSinceLastPush'
import { getRepoRootDirpath } from './getRepoRootDirpath'
import { getTestsDependentOnFilesOfRepo } from './internal/getTestsDependentOnFilesOfRepo'

/**
 * The tests to run for the changes since the last push (`getChangedFilesSinceLastPush`, `getTestsDependentOnFiles`).
 *
 * @returns `undefined` when the branch has no upstream.
 */
export async function getTestsDependentOnChangesSinceLastPush(
  options: TestSelectionOptions = {}
): Promise<string[] | undefined> {
  const { root = getRepoRootDirpath() } = options
  const files = await getChangedFilesSinceLastPush(root)
  return files ? await getTestsDependentOnFilesOfRepo(files, { ...options, root }) : undefined
}

import { getChangedFilesSince } from './internal/getChangedFilesSince'
import { getRepoRootDirpath } from './getRepoRootDirpath'

/**
 * The files changed since the last commit: those that differ from HEAD in the working tree, staged or not, deleted
 * ones included, and the new ones that git does not ignore. Sorted, as paths from the root.
 *
 * @param root - Defaults to the repo root.
 */
export async function getChangedFilesSinceLastCommit(root: string = getRepoRootDirpath()): Promise<string[]> {
  return await getChangedFilesSince(root, 'HEAD')
}

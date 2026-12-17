import { getChangedFilesSince } from './internal/getChangedFilesSince'

/**
 * The files changed since the last commit: those that differ from HEAD in the working tree, staged or not, deleted
 * ones included, and the new ones that git does not ignore. Sorted, as paths from the root.
 */
export async function getChangedFilesSinceLastCommit(): Promise<string[]> {
  return await getChangedFilesSince('HEAD')
}

import { findMergeBaseWithUpstream } from './internal/findMergeBaseWithUpstream'
import { getChangedFilesSince } from './internal/getChangedFilesSince'

/**
 * The files changed since the last push: those that differ in the working tree from the commit the branch has in
 * common with its upstream, and the new ones that git does not ignore, as `getChangedFilesSinceLastCommit` lists them.
 *
 * @returns `undefined` when the branch has no upstream.
 */
export async function getChangedFilesSinceLastPush(): Promise<string[] | undefined> {
  const base = await findMergeBaseWithUpstream()
  return base === undefined ? undefined : await getChangedFilesSince(base)
}

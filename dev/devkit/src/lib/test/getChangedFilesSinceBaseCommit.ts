import { findBaseCommit } from './findBaseCommit'
import { getChangedFilesSince } from './getChangedFilesSince'

/**
 * The files that differ in the working tree from the base commit, and the new ones that git does not ignore, listed as
 * the changes since the last commit are.
 *
 * @returns `undefined` when there is no base commit.
 */
export async function getChangedFilesSinceBaseCommit(): Promise<string[] | undefined> {
  const base = await findBaseCommit()
  return base === undefined ? undefined : await getChangedFilesSince(base)
}

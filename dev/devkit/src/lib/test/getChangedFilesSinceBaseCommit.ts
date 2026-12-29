import { findBaseCommit } from './findBaseCommit'
import { getChangedFilesSince } from './getChangedFilesSince'

/**
 * The files that differ in the working tree from the base commit (`findBaseCommit`), and the new ones that git does
 * not ignore, as `getChangedFilesSinceLastCommit` lists them.
 *
 * @returns `undefined` when there is no base commit.
 */
export async function getChangedFilesSinceBaseCommit(): Promise<string[] | undefined> {
  const base = await findBaseCommit()
  return base === undefined ? undefined : await getChangedFilesSince(base)
}

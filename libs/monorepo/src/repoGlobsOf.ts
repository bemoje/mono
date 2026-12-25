import { REPO_GLOBS_BY_ROOT } from './internal/REPO_GLOBS_BY_ROOT'
import type { RepoGlobs } from './internal/RepoGlobs'
import { getRepoRootDirpath } from './getRepoRootDirpath'

/**
 * The globs of the commands of the repo, made when the run started (`loadRepoGlobs`).
 *
 * @throws {Error} When they were not made for the root of the repo.
 */
export function repoGlobsOf(): RepoGlobs {
  const root = getRepoRootDirpath()
  const globs = REPO_GLOBS_BY_ROOT.get(root)
  if (!globs) {
    throw new Error(
      `The globs of the commands of ${root} are made when a run starts (loadRepoGlobs), and were not.`
    )
  }
  return globs
}

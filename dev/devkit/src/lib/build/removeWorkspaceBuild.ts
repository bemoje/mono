import type { Workspace } from '../../repo/workspaces/Workspace'
import { getRepoRootDirpath } from '../../repo/workspaces/getRepoRootDirpath'
import { removeWhenFree } from '@bemoje/fs/removeWhenFree'
import { resolveRemovable } from '../../repo/files/resolveRemovable'

const HELD_BUILD_TIMEOUT_MS = 10_000

/**
 * Removes the finished build of a workspace, if there is one. A build does this before it starts: when it
 * fails, the build of the version before is then not left there to be published.
 *
 * A file that is open elsewhere (on Windows: an editor, a virus scanner, the search indexer) is waited for, ten
 * seconds at most.
 *
 * @throws If the directory cannot be removed, or is a link or behind one (rejects).
 */
export async function removeWorkspaceBuild(workspace: Pick<Workspace, 'distDir'>): Promise<void> {
  const dirpath = workspace.distDir
  const removable = resolveRemovable(getRepoRootDirpath(), dirpath)
  try {
    await removeWhenFree(removable, { timeoutMs: HELD_BUILD_TIMEOUT_MS })
  } catch (error) {
    throw new Error(
      `Could not remove the build in ${dirpath}: ${(error as Error).message}. Another program may have a file in it open: close it, and build again.`,
      { cause: error }
    )
  }
}

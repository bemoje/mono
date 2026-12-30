import type { Workspace } from '../../repo/workspaces/Workspace'
import fs from 'node:fs'
import { getRepoRootDirpath } from '../../repo/workspaces/getRepoRootDirpath'
import { resolveRemovable } from '../../repo/files/resolveRemovable'

/**
 * Removes the finished build of a workspace, if there is one. A build does this before it starts: when it
 * fails, the build of the version before is then not left there to be published.
 *
 * A removal that fails because a file is open elsewhere (on Windows: an editor, a virus scanner, the search indexer) is
 * tried again by node, `attempts` times in all, `waitMs` apart.
 *
 * @throws If the directory cannot be removed, or is a link or behind one (rejects).
 */
export async function removeWorkspaceBuild(
  workspace: Pick<Workspace, 'distDir'>,
  { attempts = 5, waitMs = 500 }: { attempts?: number; waitMs?: number } = {}
): Promise<void> {
  const dirpath = workspace.distDir
  const removable = resolveRemovable(getRepoRootDirpath(), dirpath)
  try {
    await fs.promises.rm(removable, {
      recursive: true,
      force: true,
      maxRetries: attempts - 1,
      retryDelay: waitMs,
    })
  } catch (error) {
    throw new Error(
      `Could not remove the build in ${dirpath}: ${(error as Error).message}. Another program may have a file in it open: close it, and build again.`,
      { cause: error }
    )
  }
}

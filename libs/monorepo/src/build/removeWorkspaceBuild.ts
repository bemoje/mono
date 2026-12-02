import type { Workspace } from '../workspace/Workspace'
import fs from 'node:fs'
import { getWorkspaceDistDirpath } from './getWorkspaceDistDirpath'
import pathe from 'pathe'

/**
 * Removes the finished build of a workspace from .dist (`getWorkspaceDistDirpath`), if there is one. A build does this
 * before it starts: when it fails, the build of the version before is then not left there to be published.
 *
 * A removal that fails because a file is open elsewhere (on Windows: an editor, a virus scanner, the search indexer) is
 * tried again by node, `attempts` times in all, `waitMs` apart.
 *
 * @throws {Error} If the folder cannot be removed (rejects).
 */
export async function removeWorkspaceBuild(
  rootDirpath: string,
  workspace: Pick<Workspace, 'relativePath'>,
  { attempts = 5, waitMs = 500 }: { attempts?: number; waitMs?: number } = {}
): Promise<void> {
  const dirpath = getWorkspaceDistDirpath(rootDirpath, workspace)
  try {
    await fs.promises.rm(dirpath, { recursive: true, force: true, maxRetries: attempts - 1, retryDelay: waitMs })
  } catch (error) {
    throw new Error(
      `Could not remove the build in ${pathe.relative(rootDirpath, dirpath)}: ${(error as Error).message}. Another program may have a file in it open: close it, and build again.`,
      { cause: error }
    )
  }
}

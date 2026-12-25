import type { Workspace } from '../../repo/workspaces/Workspace'
import fs from 'fs-extra'
import { getRepoRootDirpath } from '../../repo/workspaces/getRepoRootDirpath'
import upath from 'upath'
import { setTimeout as wait } from 'node:timers/promises'

// What Windows answers, for a while, when a folder is renamed while another program (an editor, a virus scanner, the
// search indexer) has a file in it open
const RETRY_CODES = new Set(['EPERM', 'EBUSY', 'ENOTEMPTY', 'EACCES'])

/**
 * Moves the dist folder of a workspace, where its build was made and checked (`Workspace.buildDir`), to the folder
 * of its finished build in .dist (`Workspace.distDir`), in place of what is there. Resolves with that folder, from the repo root.
 *
 * A move that fails because a file is open elsewhere is tried again, `attempts` times in all, `waitMs` apart.
 *
 * @throws {Error} If the move fails (rejects): the build is then still in the workspace's dist folder.
 */
export async function moveWorkspaceBuild(
  workspace: Pick<Workspace, 'buildDir' | 'distDir'>,
  { attempts = 5, waitMs = 500 }: { attempts?: number; waitMs?: number } = {}
): Promise<string> {
  const root = getRepoRootDirpath()
  const from = workspace.buildDir
  const to = workspace.distDir
  const what = `the build from ${from} to ${to}`
  for (let attempt = 1; ; attempt++) {
    try {
      await fs.move(upath.join(root, from), upath.join(root, to), { overwrite: true })
      return to
    } catch (error) {
      const { code, message } = error as NodeJS.ErrnoException
      if (!RETRY_CODES.has(code!)) {
        throw new Error(`Could not move ${what}: ${message}`, { cause: error })
      }
      if (attempt >= attempts) {
        throw new Error(
          `Could not move ${what} in ${attempts} attempts: ${message}. Another program may have a file in one of the folders open: close it, and build again.`,
          { cause: error }
        )
      }
      await wait(waitMs)
    }
  }
}

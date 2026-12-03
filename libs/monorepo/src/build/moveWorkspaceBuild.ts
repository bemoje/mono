import type { Workspace } from '../workspace/Workspace'
import fs from 'fs-extra'
import { getWorkspaceBuildDirpath } from './getWorkspaceBuildDirpath'
import { getWorkspaceDistDirpath } from './getWorkspaceDistDirpath'
import upath from 'upath'
import { setTimeout as wait } from 'node:timers/promises'

// What Windows answers, for a while, when a folder is renamed while another program (an editor, a virus scanner, the
// search indexer) has a file in it open
const RETRY_CODES = new Set(['EPERM', 'EBUSY', 'ENOTEMPTY', 'EACCES'])

/**
 * Moves the dist folder of a workspace, where its build was made and checked (`getWorkspaceBuildDirpath`), to the folder
 * of its finished build in .dist (`getWorkspaceDistDirpath`), in place of what is there. Resolves with that folder.
 *
 * A move that fails because a file is open elsewhere is tried again, `attempts` times in all, `waitMs` apart.
 *
 * @throws {Error} If the move fails (rejects): the build is then still in the workspace's dist folder.
 */
export async function moveWorkspaceBuild(
  rootDirpath: string,
  workspace: Pick<Workspace, 'path' | 'relativePath'>,
  { attempts = 5, waitMs = 500 }: { attempts?: number; waitMs?: number } = {}
): Promise<string> {
  const from = getWorkspaceBuildDirpath(workspace)
  const to = getWorkspaceDistDirpath(rootDirpath, workspace)
  const what = `the build from ${upath.relative(rootDirpath, from)} to ${upath.relative(rootDirpath, to)}`
  for (let attempt = 1; ; attempt++) {
    try {
      await fs.move(from, to, { overwrite: true })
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

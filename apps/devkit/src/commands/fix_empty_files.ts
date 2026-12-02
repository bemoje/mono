import type { Logger } from '@bemoje/node/createLogger'
import fs from 'fs-extra'
import { getEmptyWorkspaceFiles } from '@bemoje/monorepo/getEmptyWorkspaceFiles'
import { getRepoRootDirpath } from '@bemoje/monorepo/getRepoRootDirpath'
import upath from 'upath'

/** The command `fix-empty-files`: deletes the empty files of the workspaces (`getEmptyWorkspaceFiles`). */
export async function fixEmptyFilesAction(_opts: unknown, { logger: log }: { logger: Logger }) {
  const root = getRepoRootDirpath()
  await removeEmptyFiles(getEmptyWorkspaceFiles(root), log, root)
}

/**
 * Deletes the files among those given that are empty (0 bytes), and says which. A file that is not there, or a folder,
 * is skipped.
 *
 * @param files - From `cwd`.
 * @param cwd - Defaults to the current working directory, the repo root.
 * @returns The files it deleted, in the order given.
 */
export async function removeEmptyFiles(
  files: readonly string[],
  log: Logger,
  cwd: string = process.cwd()
): Promise<string[]> {
  const removed: string[] = []
  for (const file of files) {
    const absolute = upath.resolve(cwd, file)
    const stat = await fs.stat(absolute).catch(() => {})
    if (stat?.isFile() && stat.size === 0) {
      log.info('Deleting empty file:', file)
      await fs.remove(absolute)
      removed.push(file)
    }
  }
  return removed
}

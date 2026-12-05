import { CheckFailedError } from '../lib/CheckFailedError'
import type { Logger } from '@bemoje/node/Logger'
import fs from 'fs-extra'
import { getEmptyWorkspaceFiles } from '@bemoje/monorepo/getEmptyWorkspaceFiles'
import { getRepoRootDirpath } from '@bemoje/monorepo/getRepoRootDirpath'
import upath from 'upath'

/** The command `fix-empty-files`: deletes the empty files of the workspaces (`getEmptyWorkspaceFiles`). */
export async function fixEmptyFilesAction(_opts: unknown, { logger: log }: { logger: Logger }) {
  const root = getRepoRootDirpath()
  await removeEmptyFiles(getEmptyWorkspaceFiles(root), log, root, { isFix: true })
}

/**
 * Deletes the files among those given that are empty (0 bytes), and says which. A file that is not there, or a folder,
 * is skipped.
 *
 * @param files - From `cwd`.
 * @param cwd - Defaults to the current working directory, the repo root.
 * @param options.isFix - Default false: it deletes nothing, and fails if a file is empty.
 * @returns The files it deleted, in the order given.
 * @throws {CheckFailedError} Naming every empty file, when `isFix` is false.
 */
export async function removeEmptyFiles(
  files: readonly string[],
  log: Logger,
  cwd: string = process.cwd(),
  options: { readonly isFix?: boolean } = {}
): Promise<string[]> {
  const { isFix = false } = options
  const empty: string[] = []
  for (const file of files) {
    const stat = await fs.stat(upath.resolve(cwd, file)).catch(() => {})
    if (stat?.isFile() && stat.size === 0) {
      empty.push(file)
    }
  }

  if (!isFix) {
    if (empty.length) {
      empty.forEach((file) => log.error(file))
      throw new CheckFailedError(`These files are empty:\n${empty.join('\n')}`)
    }
    return []
  }
  for (const file of empty) {
    log.info('Deleting empty file:', file)
    await fs.remove(upath.resolve(cwd, file))
  }
  return empty
}

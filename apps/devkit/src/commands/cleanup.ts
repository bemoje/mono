import type { DevkitCommands } from '../lib/DevkitCommands'
import type { RunContext } from '@bemoje/cli/RunContext'
import type { RunContextOf } from '@bemoje/cli/RunContextOf'
import { deleteEmptyWorkspaceFiles } from '@bemoje/monorepo/deleteEmptyWorkspaceFiles'
import { removeLeftoverWorktreeFolders } from '@bemoje/monorepo/removeLeftoverWorktreeFolders'
import { replaceEmDashesInRepoFiles } from '@bemoje/monorepo/replaceEmDashesInRepoFiles'
import { writeLibIndexFiles } from '@bemoje/monorepo/writeLibIndexFiles'

const LIB_EXPORTS_RULE =
  'the rule of what a lib exports (one export a file, named as the file, values in src/ and types in src/types/)'

/**
 * Runs repo cleanup and quick fixes, in this order: deletes the empty files of the workspaces, removes the folders that
 * removed worktrees left behind, replaces the em dash with a hyphen in the files of the repo, and writes the index
 * files of the libs, so that an index never exports a file that was deleted before it. It names each file it changes.
 *
 * @throws {Error} For what breaks the rule of what a lib exports, after the rest is written.
 */
export async function cleanupAction({ logger }: RunContextOf<DevkitCommands['cleanup']>): Promise<void> {
  for (const file of await deleteEmptyWorkspaceFiles()) {
    logger.log(file, '(deleted)')
  }
  for (const { path, error } of await removeLeftoverWorktreeFolders()) {
    if (error === undefined) {
      logger.log(path, '(deleted)')
    } else {
      logger.log(path, '(not deleted, in use)', error)
    }
  }
  for (const file of await replaceEmDashesInRepoFiles()) {
    logger.log(file, '(edited)')
  }
  await writeIndexFiles(logger)
}

async function writeIndexFiles(logger: RunContext['logger']): Promise<void> {
  const { written, removed, problems } = await writeLibIndexFiles()
  for (const file of written) {
    logger.log(file)
  }
  for (const file of removed) {
    logger.log(`${file}: removed`)
  }
  for (const { message } of problems) {
    logger.error(message)
  }
  if (problems.length) {
    const where = problems.map(({ file, key }) => {
      return `${file} ${key.replace(/^exports\[(.*)\]$/, '$1')}`
    })
    throw new Error(`What breaks ${LIB_EXPORTS_RULE}: ${where.join(', ')}`)
  }
}

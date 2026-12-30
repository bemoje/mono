import repo from '../../../../repo.config.ts'
import type { DevkitCommands } from '../lib/DevkitCommands'
import type { Removal } from '../lib/cleanup/Removal'
import type { RepoText } from '../lib/cleanup/RepoText'
import type { RunContext } from '@bemoje/cli/RunContext'
import type { RunContextOf } from '@bemoje/cli/RunContextOf'
import { Workspace } from '../repo/workspaces/Workspace'
import { deleteEmptyWorkspaceFiles } from '../lib/cleanup/deleteEmptyWorkspaceFiles'
import { findWindowsWordForDirectory } from '../lib/cleanup/findWindowsWordForDirectory'
import { getUntestedTypes } from '../lib/cleanup/getUntestedTypes'
import { readRepoTexts } from '../lib/cleanup/readRepoTexts'
import { removeLeftoverWorktreeDirectories } from '../lib/cleanup/removeLeftoverWorktreeDirectories'
import { removeStaleGateLogs } from '../lib/cleanup/removeStaleGateLogs'
import { replaceEmDashesInRepoFiles } from '../lib/cleanup/replaceEmDashesInRepoFiles'
import { writeLibIndexFiles } from '../lib/cleanup/writeLibIndexFiles'

const LIB_EXPORTS_RULE =
  'the rule of what a lib exports (one export a file, named as the file, values in src/ and types in src/types/)'

// The lib that holds only types, which no coverage sees
const TYPES_LIB = `${repo.kinds.lib}/types`

/**
 * Runs repo cleanup and quick fixes, in this order: deletes the empty files of the workspaces, removes the directories that
 * removed worktrees left behind, removes the old gate logs of closed works and tasks, replaces the em dash with a
 * hyphen in the files of the repo, and writes the index files of the libs, so that an index never exports a file that
 * was deleted before it. It names each file it changes.
 *
 * @throws For what breaks the rule of what a lib exports, for a type of the types lib with no test of its name, and
 * for a file of the repo that says the Windows word for a directory, after the rest is written.
 */
export async function cleanupAction({ logger }: RunContextOf<DevkitCommands['cleanup']>): Promise<void> {
  await deleteEmptyWorkspaceFiles((file) => {
    logger.log(file, '(deleted)')
  })
  const logRemoval = ({ path, error }: Removal) => {
    if (error === undefined) {
      logger.log(path, '(deleted)')
    } else {
      logger.log(path, '(not deleted)', error)
    }
  }
  await removeLeftoverWorktreeDirectories(logRemoval)
  await removeStaleGateLogs(logRemoval)
  const files = await readRepoTexts()
  await replaceEmDashesInRepoFiles({
    files,
    onEdited: (file) => {
      logger.log(file, '(edited)')
    },
    onSkipped: (file, link) => {
      logger.log(file, '(not edited)', `${link} is a link`)
    },
  })
  await writeIndexFiles(logger)
  checkTypesAreTested()
  checkWording(files)
}

async function writeIndexFiles(logger: RunContext['logger']): Promise<void> {
  const problems = await writeLibIndexFiles({
    onWritten: (file) => {
      logger.log(file)
    },
  })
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

function checkTypesAreTested(): void {
  // undefined only for a package.json with no name
  const untested = getUntestedTypes(Workspace.read(TYPES_LIB)!)
  if (untested.length) {
    const missing = untested.map(({ file, test }) => {
      return `${file}: write ${test}`
    })
    throw new Error(
      `Each type of ${TYPES_LIB} has a test file of its name, with type tests: ${missing.join(', ')}`
    )
  }
}

function checkWording(files: readonly RepoText[]): void {
  const places = findWindowsWordForDirectory(files)
  if (places.length) {
    throw new Error(`Say directory, not the Windows word for a directory:\n${places.join('\n')}`)
  }
}

import repo from '../../../../repo.config.ts'
import { CheckFailedError } from '../lib/CheckFailedError'
import type { DevkitCommands } from '../lib/DevkitCommands'
import type { RunContextOf } from '@bemoje/cli/RunContextOf'
import { describeLibPlatforms } from '../lib/platform/describeLibPlatforms'
import { getConfigProblems } from '../repo/config/getConfigProblems'
import { getLibNodeTies } from '../lib/platform/getLibNodeTies'
import { getPublicDevWorkspaces } from '../repo/workspaces/getPublicDevWorkspaces'
import { getRepoFileProblems } from '../repo/config/getRepoFileProblems'
import { getWorkspaces } from '../repo/workspaces/getWorkspaces'
import { loadRepoGlobs } from '../repo/config/loadRepoGlobs'

/**
 * Checks the platform each lib declares in its package.json against what ties it to node (`getLibNodeTies`,
 * `describeLibPlatforms`): the task `platform-check`. When the check fails it prints the libs declared node and the libs
 * declared neutral. For each lib that declares nothing it warns.
 *
 * It is also where the config that devkit reads is checked strictly (`getConfigProblems`), repo.config.ts too: the commands that read it
 * leave out what they cannot take, with a warning, and go on. Here every such problem in the repo is printed, and fails the check. So do the files of the repo
 * by their tags (`getRepoFileProblems`): a file git holds that is tagged `temp` or that no tag takes, and a file or a
 * place a tag names where nothing is. And so does a dev workspace that is not private (`getPublicDevWorkspaces`).
 *
 * @throws {CheckFailedError} When a lib declared neutral is tied to node, the config has a problem, a file of the
 * repo has one by its tags, or a dev workspace is not private, after it has printed each of them. A lib that declares nothing is not there yet, and never fails the check.
 */
export async function platformCheckAction({
  logger: log,
}: RunContextOf<DevkitCommands['platform-check']>): Promise<void> {
  const workspaces = getWorkspaces()
  const tiesOf = await getLibNodeTies()

  const invalid = (await getConfigProblems()).map((problem) => {
    return problem.message
  })
  const ofFiles = getRepoFileProblems(repo, (await loadRepoGlobs()).tags).map((problem) => {
    return problem.message
  })
  const publicDev = getPublicDevWorkspaces().map((workspace) => {
    return `${workspace.packageJsonPath}: a workspace of ${repo.kinds.dev}/ is never published, so its package.json says "private": true.`
  })
  const { report, warnings, failing } = describeLibPlatforms(workspaces, tiesOf)
  if (invalid.length || ofFiles.length || publicDev.length || failing.length) {
    log.log(report)
  }
  // A lib that declares nothing is not there yet: a warning, never a failure
  for (const warning of warnings) {
    log.warn(warning)
  }

  for (const message of invalid) {
    log.error(message)
  }
  const failures: string[] = []
  if (invalid.length) {
    failures.push(
      `${invalid.length} problem${invalid.length === 1 ? '' : 's'} in the config that devkit reads: the commands leave ${invalid.length === 1 ? 'it' : 'them'} out, with a warning.`
    )
  }
  for (const message of ofFiles) {
    log.error(message)
  }
  if (ofFiles.length) {
    failures.push(
      `${ofFiles.length} file${ofFiles.length === 1 ? '' : 's'} of the repo that the tags of repo.config.ts do not explain, or that git is not to hold.`
    )
  }
  for (const message of publicDev) {
    log.error(message)
  }
  if (publicDev.length) {
    failures.push(
      `${publicDev.length} workspace${publicDev.length === 1 ? '' : 's'} of ${repo.kinds.dev}/ not private: a dev workspace is never published.`
    )
  }
  if (failing.length) {
    const tied = `${failing.length} lib${failing.length === 1 ? '' : 's'} declared neutral ${failing.length === 1 ? 'is' : 'are'} tied to node: ${failing.join(', ')}.`
    log.error(tied)
    failures.push(tied)
  }
  if (failures.length) {
    throw new CheckFailedError(failures.join('\n'))
  }
}

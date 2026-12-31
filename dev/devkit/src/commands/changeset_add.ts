import type { DevkitCommands } from '../lib/DevkitCommands'
import { REBUNDLE_SUMMARY } from '../lib/changeset/REBUNDLE_SUMMARY'
import type { RunContext } from '@bemoje/cli/RunContext'
import type { RunContextOf } from '@bemoje/cli/RunContextOf'
import { failRun } from '../lib/failRun'
import { getRepoChangesetStatus } from '../lib/changeset/getRepoChangesetStatus'
import { indentLines } from '../lib/changeset/indentLines'
import { input } from '@inquirer/prompts'
import { listNeedingChangeset } from '../lib/changeset/listNeedingChangeset'
import { runChangesetCliOnTerminal } from '../lib/changeset/runChangesetCliOnTerminal'
import { runProgram } from '@bemoje/run/runProgram'
import { unlessCancelled } from '../lib/changeset/unlessCancelled'
import { writeChangeset } from '../lib/changeset/writeChangeset'

type Bump = 'patch' | 'minor' | 'major'

const BUMPS: readonly Bump[] = ['patch', 'minor', 'major']

/**
 * `changeset add`, step 3. Without --all it is the changesets CLI: it lists the changed packages first, space selects,
 * enter confirms, and it writes a changeset file under a random name, which is yours to commit. With --all it writes a
 * changeset for every workspace that step 1 marks NEEDS A CHANGESET, then stages every change in the repo and commits
 * it, with the summary as the commit message. The summary is asked for when --message is left out. --bump (patch when
 * left out) is for the workspaces whose own code or dependencies changed; an app that only carries a changed lib always
 * gets a patch.
 */
export async function changesetAddAction({
  opts,
  logger,
}: RunContextOf<DevkitCommands['changeset']['commands']['add']>): Promise<void> {
  if (!opts.all) {
    if (opts.message || opts.bump) {
      failRun(logger, 'A summary and --bump go with --all. Without --all the changesets CLI asks for them itself.')
      return
    }
    process.exitCode = await runChangesetCliOnTerminal()
    return
  }
  const bump = (opts.bump ?? 'patch') as Bump
  if (!BUMPS.includes(bump)) {
    failRun(logger, `--bump is one of ${BUMPS.join(', ')}. Got: ${opts.bump}`)
    return
  }

  const { changed, bundleOnly } = listNeedingChangeset(getRepoChangesetStatus())
  if (changed.length) {
    logger.log(`Changed, a ${bump}:\n${indentLines(changed)}`)
  }
  if (bundleOnly.length) {
    logger.log(`Only carries a changed lib, a patch:\n${indentLines(bundleOnly)}`)
  }
  if (!changed.length && !bundleOnly.length) {
    logger.log('No workspace needs a changeset. Nothing written.')
    if (!(await git('status', '--porcelain'))) {
      logger.log('Nothing to commit.')
      return
    }
  }

  const message = await askSummary(opts.message, logger)
  if (message === undefined) {
    return
  }
  if (changed.length) {
    logger.log(`Wrote ${writeChangeset('add', changed, bump, message)}`)
  }
  if (bundleOnly.length) {
    logger.log(`Wrote ${writeChangeset('rebundle', bundleOnly, 'patch', REBUNDLE_SUMMARY)}`)
  }
  await commitAll(message, logger)
}

// The summary: the one given, or else asked for on a terminal. Undefined when
// there is none: the run has failed.
async function askSummary(given: string | undefined, logger: RunContext['logger']): Promise<string | undefined> {
  const message = (given ?? '').trim()
  if (message) {
    return message
  }
  if (!process.stdin.isTTY) {
    failRun(logger, 'Give the summary with -m "<summary>": it goes into the changelogs and is the commit message.')
    return undefined
  }
  const answer = input({ message: 'Summary (it goes into the changelogs and is the commit message):' })
  const asked = ((await unlessCancelled(answer)) ?? '').trim()
  if (!asked) {
    failRun(logger, 'No summary given. Nothing written, nothing committed.')
    return undefined
  }
  return asked
}

// Stages every change in the repo and commits it with the message, when there
// is something to commit
async function commitAll(message: string, logger: RunContext['logger']): Promise<void> {
  await git('add', '--all')
  if (!(await git('status', '--porcelain'))) {
    logger.log('Nothing to commit.')
    return
  }
  try {
    await runProgram('git', ['commit', '-m', message], { stdio: 'inherit' })
  } catch {
    failRun(logger, 'The commit failed. What was written is still there, staged.')
  }
}

async function git(...args: string[]): Promise<string> {
  return (await runProgram('git', args)).stdout
}

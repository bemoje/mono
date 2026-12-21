import type { DevkitCommands } from '../lib/DevkitCommands'
import type { RunContextOf } from '@bemoje/cli/RunContextOf'
import { exitCodeOfRun } from '@bemoje/monorepo/exitCodeOfRun'
import { getRepoChangesetStatus } from '@bemoje/monorepo/getRepoChangesetStatus'
import { printChangesetStatus } from '../lib/printChangesetStatus'
import { pruneSeenMarks } from '@bemoje/monorepo/pruneSeenMarks'
import { readSeenMarks } from '@bemoje/monorepo/readSeenMarks'
import { runChangesetCliOnTerminal } from '@bemoje/monorepo/runChangesetCliOnTerminal'
import { runInstall } from '@bemoje/monorepo/runInstall'
import { runProgram } from '@bemoje/run/runProgram'
import { writeSeenMarks } from '@bemoje/monorepo/writeSeenMarks'

/**
 * `changeset version`, step 5: applies the changesets, refusing on a DOUBLE BUMP or a private or unknown workspace in a
 * changeset, then installs with the package manager of the repo, and removes the marks of what is released and the
 * dead ones (`pruneSeenMarks`). Nothing is committed or published: that is the /release command.
 */
export async function changesetVersionAction({
  logger,
}: RunContextOf<DevkitCommands['changeset']['commands']['version']>): Promise<void> {
  const status = getRepoChangesetStatus()
  if (!printChangesetStatus(logger, status)) {
    process.exitCode = 1
    return
  }
  const released = status.rows
    .filter((row) => {
      return row.verdict === 'ok: changeset' || row.verdict === 'ok: bumped by hand'
    })
    .map((row) => {
      return row.name
    })
  const marks = pruneSeenMarks(readSeenMarks(), status.releasedAt, released)
  const code =
    (await runChangesetCliOnTerminal(['version'])) ||
    exitCodeOfRun(await runInstall({ stdio: 'inherit', reject: false }))
  if (code) {
    process.exitCode = code
    return
  }
  writeSeenMarks(marks)
  await runProgram('git', ['status', '--short'], { stdio: 'inherit' })
  logger.log('\nLook the changes over and commit them. Nothing is published yet.')
}

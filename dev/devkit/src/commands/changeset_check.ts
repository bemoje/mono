import repo from '../../../../repo.config.ts'
import { CheckFailedError } from '../lib/CheckFailedError'
import type { DevkitCommands } from '../lib/DevkitCommands'
import type { RunContextOf } from '@bemoje/cli/RunContextOf'
import { describeChangesetStatusRow } from '../lib/changeset/describeChangesetStatusRow'
import { describeVersionBlockers } from '../lib/changeset/describeVersionBlockers'
import { getRepoChangesetStatus } from '../lib/changeset/getRepoChangesetStatus'
import { getWorkspaces } from '../repo/workspaces/getWorkspaces'
import { runGit } from '../lib/test/runGit'

const HOW_TO_MEND = [
  `Write ${repo.root.changesets}/<what-changed>.md for what changed,`,
  'run `yarn dk changeset rebundle` for an app that only bundles a changed lib,',
  'or `yarn dk changeset seen <workspaces...> --why "<one line>"` for a change that alters nothing published.',
].join(' ')

/**
 * `changeset check`, a step of the gates: fails while a published workspace NEEDS A CHANGESET, and on what
 * `changeset version` refuses. Prints only what fails, and writes nothing.
 *
 * @throws Saying what to do. Also in a shallow clone, where the last releases cannot be told.
 */
export async function changesetCheckAction({
  logger,
}: RunContextOf<DevkitCommands['changeset']['commands']['check']>): Promise<void> {
  const [isShallow] = await runGit(['rev-parse', '--is-shallow-repository'])
  if (isShallow === 'true') {
    throw new CheckFailedError(
      'The last releases cannot be told in a shallow clone: run `git fetch --unshallow`, then this again.'
    )
  }
  // An earlier step of the gate may have rewritten a package.json since they
  // were read
  getWorkspaces.cache.clear()
  const status = getRepoChangesetStatus()
  const failing = status.rows.filter(({ verdict }) => {
    return verdict === 'NEEDS A CHANGESET' || verdict === 'DOUBLE BUMP'
  })
  const blockers = describeVersionBlockers(status)
  for (const line of [...failing.map(describeChangesetStatusRow), ...blockers]) {
    logger.error(line)
  }
  const needing = failing.filter(({ verdict }) => {
    return verdict === 'NEEDS A CHANGESET'
  })
  if (needing.length) {
    throw new CheckFailedError(`${needing.length} published workspace(s) need a changeset. ${HOW_TO_MEND}`)
  }
  if (blockers.length) {
    throw new CheckFailedError('The changesets cannot be applied: correct them as said above.')
  }
}

import type { DevkitCommands } from '../lib/DevkitCommands'
import { REBUNDLE_SUMMARY } from '../lib/changeset/REBUNDLE_SUMMARY'
import type { RunContextOf } from '@bemoje/cli/RunContextOf'
import { getRepoChangesetStatus } from '../lib/changeset/getRepoChangesetStatus'
import { indentLines } from '../lib/changeset/indentLines'
import { listNeedingChangeset } from '../lib/changeset/listNeedingChangeset'
import { writeChangeset } from '../lib/changeset/writeChangeset'

/** `changeset rebundle`, step 2: one patch changeset for every app that is unreleased only because a lib it carries changed. */
export async function changesetRebundleAction({
  logger,
}: RunContextOf<DevkitCommands['changeset']['commands']['rebundle']>): Promise<void> {
  const names = listNeedingChangeset(getRepoChangesetStatus()).bundleOnly
  if (!names.length) {
    logger.log('No app is unreleased only because of a lib it carries. Nothing written.')
    return
  }
  const file = writeChangeset('rebundle', names, 'patch', REBUNDLE_SUMMARY)
  logger.log(`Wrote ${file}, a patch for:\n${indentLines(names)}`)
}

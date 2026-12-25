import type { DevkitCommands } from '../lib/DevkitCommands'
import type { RunContextOf } from '@bemoje/cli/RunContextOf'
import { getRepoChangesetStatus } from '../lib/changeset/getRepoChangesetStatus'
import { printChangesetStatus } from '../lib/changeset/printChangesetStatus'

/**
 * `changeset status`, step 1: prints the table (`getRepoChangesetStatus`). Exits with 1 on a DOUBLE BUMP or a changeset
 * that names a private or unknown workspace.
 */
export async function changesetStatusAction({
  logger,
}: RunContextOf<DevkitCommands['changeset']['commands']['status']>): Promise<void> {
  if (!printChangesetStatus(logger, getRepoChangesetStatus())) {
    process.exitCode = 1
  }
}

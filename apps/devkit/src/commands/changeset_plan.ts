import { runChangesetCliOnTerminal } from '../lib/changeset/runChangesetCliOnTerminal'

/** `changeset plan`, step 4: the versions that the changesets add up to, as the changesets CLI says. */
export async function changesetPlanAction(): Promise<void> {
  process.exitCode = await runChangesetCliOnTerminal(['status', '--verbose'])
}

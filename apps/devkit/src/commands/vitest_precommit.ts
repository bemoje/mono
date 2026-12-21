import type { DevkitCommands } from '../lib/DevkitCommands'
import type { RunContextOf } from '@bemoje/cli/RunContextOf'
import { getTestsDependentOnChangesSinceLastCommit } from '@bemoje/monorepo/getTestsDependentOnChangesSinceLastCommit'
import { importGraphOfRepo } from '../lib/importGraphOfRepo'
import { onlyTestsOfRepo } from '@bemoje/monorepo/onlyTestsOfRepo'
import { runSelectedTests } from '../lib/runSelectedTests'

/**
 * `dk vitest precommit`: runs the tests that the changes since the last commit affect; what vitest prints is held (not
 * with `--debug`), and every test that was to run must have run.
 */
export async function vitestPrecommitAction({
  logger,
  opts,
}: RunContextOf<DevkitCommands['vitest']['commands']['precommit']>): Promise<void> {
  const imports = await importGraphOfRepo(logger)
  const tests = await onlyTestsOfRepo(await getTestsDependentOnChangesSinceLastCommit({ imports }))
  await runSelectedTests(tests, { since: 'last commit', isDebug: Boolean(opts.debug), logger })
}

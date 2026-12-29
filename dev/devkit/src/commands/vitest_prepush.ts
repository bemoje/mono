import type { DevkitCommands } from '../lib/DevkitCommands'
import type { RunContextOf } from '@bemoje/cli/RunContextOf'
import { getTestsDependentOnChangesSinceBaseCommit } from '../lib/test/getTestsDependentOnChangesSinceBaseCommit'
import { importGraphOfRepo } from '../lib/test/importGraphOfRepo'
import { onlyTestsOfRepo } from '../lib/test/onlyTestsOfRepo'
import { runSelectedTests } from '../lib/test/runSelectedTests'

/**
 * `dk vitest prepush`: runs the tests that the changes since the base commit affect (`findBaseCommit`), or every test
 * when there is none; what vitest prints is held (not with `--debug`), and every test that was to run must have run.
 */
export async function vitestPrepushAction({
  logger,
  opts,
}: RunContextOf<DevkitCommands['vitest']['commands']['prepush']>): Promise<void> {
  const imports = await importGraphOfRepo(logger)
  const selected = await getTestsDependentOnChangesSinceBaseCommit({ imports })
  const tests = selected && (await onlyTestsOfRepo(selected))
  if (tests === undefined) {
    logger.log('No base commit: every test runs.')
  }
  await runSelectedTests(tests, { since: 'base commit', isDebug: Boolean(opts.debug), logger })
}

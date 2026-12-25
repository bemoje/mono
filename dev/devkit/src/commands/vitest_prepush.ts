import type { DevkitCommands } from '../lib/DevkitCommands'
import type { RunContextOf } from '@bemoje/cli/RunContextOf'
import { getTestsDependentOnChangesSinceLastPush } from '../lib/test/getTestsDependentOnChangesSinceLastPush'
import { importGraphOfRepo } from '../lib/test/importGraphOfRepo'
import { onlyTestsOfRepo } from '../lib/test/onlyTestsOfRepo'
import { runSelectedTests } from '../lib/test/runSelectedTests'

/**
 * `dk vitest prepush`: runs the tests that the changes since the last push affect, or every test when the branch has
 * no upstream; what vitest prints is held (not with `--debug`), and every test that was to run must have run.
 */
export async function vitestPrepushAction({
  logger,
  opts,
}: RunContextOf<DevkitCommands['vitest']['commands']['prepush']>): Promise<void> {
  const imports = await importGraphOfRepo(logger)
  const selected = await getTestsDependentOnChangesSinceLastPush({ imports })
  const tests = selected && (await onlyTestsOfRepo(selected))
  if (tests === undefined) {
    logger.log('No upstream branch: every test runs.')
  }
  await runSelectedTests(tests, { since: 'last push', isDebug: Boolean(opts.debug), logger })
}

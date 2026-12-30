import type { DevkitCommands } from '../lib/DevkitCommands'
import type { RunContextOf } from '@bemoje/cli/RunContextOf'
import repo from '../../../../repo.config.ts'
import { runVitest } from '../lib/test/runVitest'

/**
 * `dk vitest prepublish`: runs every test with coverage: vitest fails for each file that is not covered in full. Its
 * output is held, and printed only when it fails, or as it goes with `--debug`; it fails too when a test file of the
 * repo did not run.
 */
export async function vitestPrepublishAction({
  opts,
}: RunContextOf<DevkitCommands['vitest']['commands']['prepublish']>): Promise<void> {
  await runVitest([`--config=${repo.root.vitestConfig}`, `--reporter=agent`, '--run', '--coverage'], {
    tests: undefined,
    isHeld: !opts.debug,
  })
}

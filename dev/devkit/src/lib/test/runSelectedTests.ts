import type { RunContext } from '@bemoje/cli/RunContext'
import { choosePathsForToolCommandLine } from './choosePathsForToolCommandLine'
import fs from 'fs-extra'
import repo from '../../../../../repo.config.ts'
import { runVitest } from './runVitest'

// The run of a gate: what the changes are since, and whether it is debugged
type TestGate = {
  /** What the changes are since: `last commit`. */
  readonly since: string
  /** With `--debug`: what vitest prints is not held, and how many tests are affected is logged. */
  readonly isDebug: boolean
  readonly logger: RunContext['logger']
}

/**
 * Runs vitest on the tests; a deleted test is left out, and none runs when none is left.
 */
export async function runSelectedTests(
  /** Undefined: every test. */
  tests: readonly string[] | undefined,
  /**
   * Set for a gate: its run is checked, and held unless debugged. Not set: a person's run, live and not
   * checked.
   */
  gate?: TestGate
): Promise<void> {
  const existing = tests?.filter((test) => {
    return fs.existsSync(test)
  })
  if (gate?.isDebug && existing) {
    gate.logger.debug(`${existing.length} test files affected by changes since ${gate.since}`)
  }
  const chosen = choosePathsForToolCommandLine(existing ?? [], { isEverything: existing === undefined })
  // No paths is every test: nothing runs only when there is nothing chosen
  if (chosen) {
    await runVitest(
      [
        `--config=${repo.root.vitestConfig}`,
        `--reporter=agent`,
        ...'--cache --fs-module-cache --fs-module-cache-path'.split(' '),
        `${repo.root.caches.vitest}/modules`,
        '--run',
        ...chosen.paths,
      ],
      gate && { tests: existing, isHeld: !gate.isDebug }
    )
  }
}

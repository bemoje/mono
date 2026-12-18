import { choosePathsForToolCommandLine } from '../lib/choosePathsForToolCommandLine'
import fs from 'fs-extra'
import { getTestsDependentOnChangesSinceLastCommit } from '@bemoje/monorepo/getTestsDependentOnChangesSinceLastCommit'
import { getTestsDependentOnChangesSinceLastPush } from '@bemoje/monorepo/getTestsDependentOnChangesSinceLastPush'
import { runNpmBin } from '@bemoje/run/runNpmBin'
import type { DevkitCommands } from '../lib/DevkitCommands'
import type { RunContextAny } from '@bemoje/cli/RunContextAny'
import type { RunContextOf } from '@bemoje/cli/RunContextOf'

/** `dk vitest`: runs selected test files. */
export async function vitestRunAction(
  ctx: RunContextOf<DevkitCommands['vitest']['commands']['run']>
): Promise<void> {
  await runSelectedTests(ctx, {
    tests: ctx.args.flat(),
  })
}

/** `dk vitest prepublish`: runs every test with coverage: vitest fails for each file that is not covered in full. */
export async function vitestPrepublishAction(): Promise<void> {
  await runNpmBin(
    'vitest',
    [
      '--config=vitest.config.ts', //
      `--reporter=agent`,
      '--run',
      '--coverage',
    ],
    { stdio: 'inherit' }
  )
}

/** `dk vitest precommit`: runs the tests that the changes since the last commit affect. */
export async function vitestPrecommitAction(
  ctx: RunContextOf<DevkitCommands['vitest']['commands']['precommit']>
): Promise<void> {
  const { importGraphOfRepo } = await import('../lib/importGraphOfRepo')
  const imports = await importGraphOfRepo(ctx)
  const tests = await getTestsDependentOnChangesSinceLastCommit({ imports })
  await runSelectedTests(ctx, {
    tests,
    since: 'last commit',
  })
}

/**
 * `dk vitest prepush`: runs the tests that the changes since the last push affect, or every test when the branch has
 * no upstream.
 */
export async function vitestPrepushAction(
  ctx: RunContextOf<DevkitCommands['vitest']['commands']['prepush']>
): Promise<void> {
  const { importGraphOfRepo } = await import('../lib/importGraphOfRepo')
  const imports = await importGraphOfRepo(ctx)
  const tests = await getTestsDependentOnChangesSinceLastPush({ imports })
  if (tests === undefined) {
    ctx.logger.log('No upstream branch: every test runs.')
  }
  await runSelectedTests(ctx, {
    tests,
    since: 'last push',
  })
}

/**
 * Runs vitest on the tests, and logs how many there are; a deleted test is left out, and none runs when none is left.
 *
 * @param tests - Undefined: every test.
 * @param since - What the changes are since: `last commit`.
 */
async function runSelectedTests(
  ctx: RunContextAny,
  options: {
    tests: readonly string[] | undefined
    since?: string
  }
): Promise<void> {
  const existing = options.tests?.filter((test) => {
    return fs.existsSync(test)
  })
  if (options.since && existing) {
    ctx.logger.log(`${existing.length} test files affected by changes since ${options.since}`)
  }
  const chosen = choosePathsForToolCommandLine(existing ?? [], existing === undefined)
  if (chosen) {
    await runNpmBin(
      'vitest',
      [
        '--config=vitest.config.ts',
        `--reporter=agent`,
        ...'--cache --fs-module-cache --fs-module-cache-path .cache/vitest/modules'.split(' '),
        '--run',
        ...chosen.paths,
      ],
      { stdio: 'inherit' }
    )
  }
}

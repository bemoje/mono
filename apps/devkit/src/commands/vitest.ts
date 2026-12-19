import { ExecaError } from '@bemoje/run/ExecaError'
import { checkTestsRan } from '../lib/checkTestsRan'
import { choosePathsForToolCommandLine } from '../lib/choosePathsForToolCommandLine'
import colors from 'ansi-colors'
import fs from 'fs-extra'
import { getTestsDependentOnChangesSinceLastCommit } from '@bemoje/monorepo/getTestsDependentOnChangesSinceLastCommit'
import { getTestsDependentOnChangesSinceLastPush } from '@bemoje/monorepo/getTestsDependentOnChangesSinceLastPush'
import { onlyTestsOfRepo } from '../lib/onlyTestsOfRepo'
import { runNpmBin } from '@bemoje/run/runNpmBin'
import { toError } from '@bemoje/object/toError'
import repo from '../../../../repo.config.ts'
import type { DevkitCommands } from '../lib/DevkitCommands'
import type { RunContext } from '@bemoje/cli/RunContext'
import type { RunContextOf } from '@bemoje/cli/RunContextOf'

/** `dk vitest`: runs selected test files. */
export async function vitestRunAction(
  ctx: RunContextOf<DevkitCommands['vitest']['commands']['run']>
): Promise<void> {
  await runSelectedTests(ctx, {
    tests: ctx.args.flat(),
  })
}

/**
 * `dk vitest prepublish`: runs every test with coverage: vitest fails for each file that is not covered in full. Its
 * output is held, and printed only when it fails, or as it goes with `--debug`; it fails too when a test file of the
 * repo did not run.
 */
export async function vitestPrepublishAction(
  ctx: RunContextOf<DevkitCommands['vitest']['commands']['prepublish']>
): Promise<void> {
  await runVitest(
    [
      '--config=vitest.config.ts', //
      `--reporter=agent`,
      '--run',
      '--coverage',
    ],
    { tests: undefined, isHeld: !ctx.opts?.debug }
  )
}

/** `dk vitest precommit`: runs the tests that the changes since the last commit affect; what vitest prints is held (not with `--debug`), and every test that was to run must have run. */
export async function vitestPrecommitAction(
  ctx: RunContextOf<DevkitCommands['vitest']['commands']['precommit']>
): Promise<void> {
  const { importGraphOfRepo } = await import('../lib/importGraphOfRepo')
  const imports = await importGraphOfRepo(ctx)
  const tests = await onlyTestsOfRepo(await getTestsDependentOnChangesSinceLastCommit({ imports }))
  await runSelectedTests(ctx, {
    tests,
    since: 'last commit',
    gate: { isHeld: !ctx.opts?.debug },
  })
}

/**
 * `dk vitest prepush`: runs the tests that the changes since the last push affect, or every test when the branch has
 * no upstream; what vitest prints is held (not with `--debug`), and every test that was to run must have run.
 */
export async function vitestPrepushAction(
  ctx: RunContextOf<DevkitCommands['vitest']['commands']['prepush']>
): Promise<void> {
  const { importGraphOfRepo } = await import('../lib/importGraphOfRepo')
  const imports = await importGraphOfRepo(ctx)
  const selected = await getTestsDependentOnChangesSinceLastPush({ imports })
  const tests = selected && (await onlyTestsOfRepo(selected))
  if (tests === undefined) {
    ctx.logger.log('No upstream branch: every test runs.')
  }
  await runSelectedTests(ctx, {
    tests,
    since: 'last push',
    gate: { isHeld: !ctx.opts?.debug },
  })
}

/**
 * Runs vitest on the tests, and with `--debug` logs how many there are; a deleted test is left out, and none runs when
 * none is left.
 *
 * @param tests - Undefined: every test.
 * @param since - What the changes are since: `last commit`.
 * @param gate - Set for a gate: its run is checked, and held unless `isHeld` is false (see `runVitest`). Not set: a
 * person's run, live and not checked.
 */
async function runSelectedTests(
  ctx: RunContext,
  options: {
    tests: readonly string[] | undefined
    since?: string
    gate?: { isHeld: boolean }
  }
): Promise<void> {
  const existing = options.tests?.filter((test) => {
    return fs.existsSync(test)
  })
  if (options.since && existing && ctx.opts?.debug) {
    ctx.logger.debug(`${existing.length} test files affected by changes since ${options.since}`)
  }
  const chosen = choosePathsForToolCommandLine(existing ?? [], existing === undefined)
  // No paths is every test: nothing runs only when there is nothing chosen
  if (chosen) {
    await runVitest(
      [
        '--config=vitest.config.ts',
        `--reporter=agent`,
        ...'--cache --fs-module-cache --fs-module-cache-path .cache/vitest/modules'.split(' '),
        '--run',
        ...chosen.paths,
      ],
      options.gate && { tests: existing, ...options.gate }
    )
  }
}

/**
 * Runs vitest on the files that were to run. Held, its stdout and stderr are kept in the order it wrote them and printed
 * only when it fails, and the failure is passed on, to end the process as a failed tool does; not held, it prints as it
 * goes. When it passes, its own report must list each test file that was to run (`checkTestsRan`). It is given color
 * when devkit prints color, as it has none in a pipe.
 *
 * @param run.tests - The test files that were to run, undefined for every test of the repo. Undefined for the whole
 * `run`: no check, as for a person who runs the tests to see them.
 */
async function runVitest(
  args: string[],
  run?: { tests: readonly string[] | undefined; isHeld: boolean }
): Promise<void> {
  if (!run) {
    await runNpmBin('vitest', args, { stdio: 'inherit' })
    return
  }
  const reportFile = `${repo.paths.caches.vitest}/report-${process.pid}.json`
  const reportArgs = [...args, '--reporter=json', `--outputFile.json=${reportFile}`]
  try {
    if (run.isHeld) {
      await runNpmBin('vitest', reportArgs, { all: true, env: colors.enabled ? { FORCE_COLOR: '1' } : {} })
    } else {
      await runNpmBin('vitest', reportArgs, { stdio: ['ignore', 'inherit', 'inherit'] })
    }
    await checkTestsRan(reportFile, run.tests)
  } catch (error) {
    if (error instanceof ExecaError && error.all) {
      process.stdout.write(`${error.all}\n`)
    }
    throw toError(error)
  } finally {
    await fs.remove(reportFile)
  }
}

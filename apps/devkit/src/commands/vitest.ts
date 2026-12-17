import { choosePathsForToolCommandLine } from '../lib/choosePathsForToolCommandLine'
import { createImportGraph } from '../lib/createImportGraph'
import fs from 'fs-extra'
import { getRepoRootDirpath } from '@bemoje/monorepo/getRepoRootDirpath'
import { getTestsDependentOnChangesSinceLastCommit } from '@bemoje/monorepo/getTestsDependentOnChangesSinceLastCommit'
import { getTestsDependentOnChangesSinceLastPush } from '@bemoje/monorepo/getTestsDependentOnChangesSinceLastPush'
import { loadRepoGlobs } from '../lib/repoGlobs'
import { runNpmBin } from '@bemoje/run/runNpmBin'
import type { RunContext } from '@bemoje/cli/RunContext'
import type { RunContextAny } from '@bemoje/cli/RunContextAny'
import type { DevkitGlobalOptions } from '../lib/DevkitGlobalOptions'

/** The arguments of vitest for the tests a change affects, before their files. */
const SELECTED_TESTS_ARGS = [
  '--config=vitest.config.ts',
  `--reporter=agent`,
  ...'--cache --fs-module-cache --fs-module-cache-path .cache/vitest/modules'.split(' '),
  '--run',
]

/** The arguments of vitest for every test, with coverage. */
const ALL_TESTS_WITH_COVERAGE_ARGS = [
  '--config=vitest.config.ts', //
  `--reporter=agent`,
  '--run',
  '--coverage',
]

/** `dk vitest-precommit`: runs the tests that the changes since the last commit affect. */
export async function vitestPrecommitAction(ctx: RunContext<[], DevkitGlobalOptions>): Promise<void> {
  const imports = await importGraphOfRepo(ctx)
  const tests = await getTestsDependentOnChangesSinceLastCommit({ imports })
  await runSelectedTests(ctx, {
    tests,
    since: 'last commit',
  })
}

/**
 * `dk vitest-prepush`: runs the tests that the changes since the last push affect, or every test when the branch has
 * no upstream.
 */
export async function vitestPrepushAction(ctx: RunContext<[], DevkitGlobalOptions>): Promise<void> {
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

/** `dk vitest-prepublish`: runs every test with coverage: vitest fails for each file that is not covered in full. */
export async function vitestPrepublishAction(): Promise<void> {
  await runNpmBin('vitest', ALL_TESTS_WITH_COVERAGE_ARGS, { cwd: getRepoRootDirpath(), stdio: 'inherit' })
}

/** The globs of the repo (their problems are warnings: `platform-check` fails on them), then the graph of its imports. */
async function importGraphOfRepo(ctx: RunContextAny) {
  const { problems } = await loadRepoGlobs()
  for (const { message } of problems) {
    ctx.logger.warn(message)
  }
  return await createImportGraph()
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
    since: string
  }
): Promise<void> {
  const existing = options.tests?.filter((test) => {
    return fs.existsSync(test)
  })
  if (existing) {
    ctx.logger.log(`${existing.length} test files affected by changes since ${options.since}`)
  }
  const chosen = choosePathsForToolCommandLine(existing ?? [], existing === undefined)
  if (chosen) {
    await runNpmBin('vitest', [...SELECTED_TESTS_ARGS, ...chosen.paths], { stdio: 'inherit' })
  }
}

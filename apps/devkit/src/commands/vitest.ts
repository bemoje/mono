import type { ConsoleLike } from '@bemoje/cli/ConsoleLike'
import { checkCoverage } from '../lib/checkCoverage'
import { choosePathsForToolCommandLine } from '../lib/choosePathsForToolCommandLine'
import { createImportGraph } from '../lib/createImportGraph'
import fs from 'fs-extra'
import { getRepoRootDirpath } from '@bemoje/monorepo/getRepoRootDirpath'
import { getTestsDependentOnChangesSinceLastCommit } from '@bemoje/monorepo/getTestsDependentOnChangesSinceLastCommit'
import { getTestsDependentOnChangesSinceLastPush } from '@bemoje/monorepo/getTestsDependentOnChangesSinceLastPush'
import { loadRepoGlobs } from '../lib/repoGlobs'
import { runNpmBin } from '@bemoje/run/runNpmBin'
import { toError } from '@bemoje/object/toError'
import upath from 'upath'

/** The arguments of vitest for the tests a change affects, before their files. */
const SELECTED_TESTS_ARGS = [
  '--config=vitest.config.ts',
  `--reporter=dot`,
  ...'--cache --fs-module-cache --fs-module-cache-path .cache/vitest/modules'.split(' '),
  '--run',
]

/** The arguments of vitest for every test, with coverage. */
const ALL_TESTS_WITH_COVERAGE_ARGS = [
  '--config=vitest.config.ts', //
  `--reporter=dot`,
  '--run',
  '--coverage',
]

/** `dk vitest-precommit`: runs the tests that the changes since the last commit affect. */
export async function vitestPrecommitAction({ logger }: { logger: ConsoleLike }): Promise<void> {
  const root = getRepoRootDirpath()
  const imports = await importGraphOfRepo(root, logger)
  const tests = await getTestsDependentOnChangesSinceLastCommit({ root, imports })
  await runSelectedTests(tests, 'last commit', root, logger)
}

/**
 * `dk vitest-prepush`: runs the tests that the changes since the last push affect, or every test when the branch has
 * no upstream.
 */
export async function vitestPrepushAction({ logger }: { logger: ConsoleLike }): Promise<void> {
  const root = getRepoRootDirpath()
  const imports = await importGraphOfRepo(root, logger)
  const tests = await getTestsDependentOnChangesSinceLastPush({ root, imports })
  if (tests === undefined) {
    logger.log('No upstream branch: every test runs.')
  }
  await runSelectedTests(tests, 'last push', root, logger)
}

/**
 * `dk vitest-prepublish`: runs every test with coverage, then checks that every file is covered in full (`checkCoverage`),
 * also when vitest failed. It ends with the failure of vitest, else with that of the check.
 */
export async function vitestPrepublishAction({ logger }: { logger: ConsoleLike }): Promise<void> {
  const root = getRepoRootDirpath()
  const vitestFailure = await failureOf(() => {
    return runNpmBin('vitest', ALL_TESTS_WITH_COVERAGE_ARGS, { cwd: root, stdio: 'inherit' })
  })
  const coverageFailure = await failureOf(() => {
    return checkCoverage(logger)
  })
  const failure = vitestFailure ?? coverageFailure
  if (failure) {
    throw toError(failure)
  }
}

/** The globs of the repo (their problems are warnings: `platform-check` fails on them), then the graph of its imports. */
async function importGraphOfRepo(root: string, logger: ConsoleLike) {
  const { problems } = await loadRepoGlobs(root)
  for (const { message } of problems) {
    logger.warn(message)
  }
  return await createImportGraph(root)
}

/**
 * Runs vitest on the tests, and logs how many there are; a deleted test is left out, and none runs when none is left.
 *
 * @param tests - Undefined: every test.
 * @param since - What the changes are since: `last commit`.
 */
async function runSelectedTests(
  tests: readonly string[] | undefined,
  since: string,
  root: string,
  logger: ConsoleLike
): Promise<void> {
  const existing = tests?.filter((test) => {
    return fs.existsSync(upath.join(root, test))
  })
  if (existing) {
    logger.log(`${existing.length} test files affected by changes since ${since}`)
  }
  const chosen = choosePathsForToolCommandLine(existing ?? [], existing === undefined)
  if (chosen) {
    await runNpmBin('vitest', [...SELECTED_TESTS_ARGS, ...chosen.paths], { cwd: root, stdio: 'inherit' })
  }
}

/** What the run throws, or undefined when it passes. */
async function failureOf(run: () => Promise<unknown>): Promise<unknown> {
  try {
    await run()
  } catch (error) {
    return error
  }
}

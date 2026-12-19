import { CheckFailedError } from './CheckFailedError'
import { expandGlobs } from '@bemoje/tasks/expandGlobs'
import fs from 'fs-extra'
import { findTestFilesNotRun } from './findTestFilesNotRun'
import { getRepoRootDirpath } from '@bemoje/monorepo/getRepoRootDirpath'
import { loadRepoGlobs } from './repoGlobs'
import { toError } from '@bemoje/object/toError'

const MAX_NAMED = 10

/**
 * Fails unless vitest's own report lists every test file that was to run: a gate that says OK has run its tests.
 *
 * @param reportFile - The file of vitest's json reporter.
 * @param tests - The files that were to run; undefined: every test file of the repo. Vitest may have run more.
 * @throws {CheckFailedError} For a file missing from the report, and when the report is missing or cannot be read: the
 * check could not be made.
 */
export async function checkTestsRan(reportFile: string, tests: readonly string[] | undefined): Promise<void> {
  const root = getRepoRootDirpath()
  const expected = tests ?? (await expandGlobs((await loadRepoGlobs()).tests.files, { root }))
  let missing: string[]
  try {
    missing = findTestFilesNotRun(expected, await fs.readFile(reportFile, 'utf8'), root)
  } catch (error) {
    throw new CheckFailedError(
      `The check that the tests ran could not be made: the report of vitest (${reportFile}) is not usable: ${toError(error).message}`
    )
  }
  if (missing.length) {
    const named = missing.slice(0, MAX_NAMED).join(', ')
    const more = missing.length > MAX_NAMED ? ` and ${missing.length - MAX_NAMED} more` : ''
    throw new CheckFailedError(
      `The check that the tests ran failed: ${missing.length} test files that were to run are not in the report of vitest: ${named}${more}.`
    )
  }
}

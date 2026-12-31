import type { ReportedChanges } from './ReportedChanges'
import type { RunContext } from '@bemoje/cli/RunContext'
import { getTestsRunForFiles } from './getTestsRunForFiles'
import { testFilesOfRepo } from '../test/testFilesOfRepo'

/**
 * The changed files with the tests that the gate runs for them. Where what changed is not known, no file is listed and
 * every test is, with a warning.
 */
export async function getReportedChanges(
  files: readonly string[] | undefined,
  logger: RunContext['logger']
): Promise<ReportedChanges> {
  if (files === undefined) {
    logger.warn('No base commit: what changed is not known, so every test runs.')
    return { files: [], tests: await testFilesOfRepo() }
  }
  return { files, tests: await getTestsRunForFiles(files, logger) }
}

import type { RunContext } from '@bemoje/cli/RunContext'
import { getTestsDependentOnFiles } from '../test/getTestsDependentOnFiles'
import { importGraphOfRepo } from '../test/importGraphOfRepo'
import { onlyTestsOfRepo } from '../test/onlyTestsOfRepo'

/**
 * The tests that `vitest precommit` runs for a change to the files: those of `getTestsDependentOnFiles` that vitest
 * runs (`onlyTestsOfRepo`).
 */
export async function getTestsRunForFiles(
  files: readonly string[],
  logger: RunContext['logger']
): Promise<string[]> {
  const imports = await importGraphOfRepo(logger)
  return await onlyTestsOfRepo(getTestsDependentOnFiles(files, imports))
}

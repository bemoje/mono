import type { RunContext } from '@bemoje/cli/RunContext'
import { createImportGraph } from './createImportGraph'
import { loadRepoGlobs } from '../../repo/config/loadRepoGlobs'

/** The globs of the repo (their problems are warnings: `platform-check` fails on them), then the graph of its imports. */
export async function importGraphOfRepo(logger: RunContext['logger']): Promise<Map<string, string[]>> {
  const { problems, testReads, tests } = await loadRepoGlobs()
  for (const { message } of problems) {
    logger.warn(message)
  }
  return await createImportGraph(testReads, tests.config)
}

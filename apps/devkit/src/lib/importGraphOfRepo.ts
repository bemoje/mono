import type { RunContext } from '@bemoje/cli/RunContext'
import { createImportGraph } from '@bemoje/monorepo/createImportGraph'
import { loadRepoGlobs } from '@bemoje/monorepo/loadRepoGlobs'

/** The globs of the repo (their problems are warnings: `platform-check` fails on them), then the graph of its imports. */
export async function importGraphOfRepo(logger: RunContext['logger']): Promise<Map<string, string[]>> {
  const { problems } = await loadRepoGlobs()
  for (const { message } of problems) {
    logger.warn(message)
  }
  return await createImportGraph()
}

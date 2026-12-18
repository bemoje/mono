import type { RunContext } from '@bemoje/cli/RunContext'
import { createImportGraph } from './createImportGraph'
import { loadRepoGlobs } from './repoGlobs'

/** The globs of the repo (their problems are warnings: `platform-check` fails on them), then the graph of its imports. */
export async function importGraphOfRepo(ctx: RunContext) {
  const { problems } = await loadRepoGlobs()
  for (const { message } of problems) {
    ctx.logger.warn(message)
  }
  return await createImportGraph()
}

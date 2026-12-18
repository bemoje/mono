import type { RunContextAny } from 'libs/cli/src/types/RunContextAny'
import { createImportGraph } from './createImportGraph'
import { loadRepoGlobs } from './repoGlobs'

/** The globs of the repo (their problems are warnings: `platform-check` fails on them), then the graph of its imports. */
export async function importGraphOfRepo(ctx: RunContextAny) {
  const { problems } = await loadRepoGlobs()
  for (const { message } of problems) {
    ctx.logger.warn(message)
  }
  return await createImportGraph()
}

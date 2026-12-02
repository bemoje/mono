import type { Logger } from '@bemoje/node/createLogger'
import { outputFileIfChanged } from '../lib/outputFileIfChanged'
import { renderReadme } from '../lib/renderReadme'
import { runTool } from '../lib/runTool'

/** Writes the root README.md from its template, then formats every README of the repo with prettier. */
export async function buildReadmeAction(_opts: unknown, { logger: log }: { logger: Logger }) {
  await outputFileIfChanged('README.md', await renderReadme(), log)
  const { exitCode } = await runTool('fix-prettier', ['README.md', 'libs/*/README.md', 'apps/*/README.md'])
  if (exitCode) {
    log.error('prettier could not format the READMEs')
    process.exitCode = exitCode
  }
}

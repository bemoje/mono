import type { Logger } from '@bemoje/node/createLogger'
import { findPackageBin } from '@bemoje/monorepo/findPackageBin'
import { outputFileIfChanged } from '../lib/outputFileIfChanged'
import { renderReadme } from '../lib/renderReadme'
import { runChild } from '@bemoje/monorepo/runChild'

/** Writes the root README.md from its template, then formats every README of the repo with prettier. */
export async function buildReadmeAction(_opts: unknown, { logger: log }: { logger: Logger }) {
  await outputFileIfChanged('README.md', await renderReadme(), log)
  const exitCode = await formatReadmes()
  if (exitCode) {
    log.error('prettier could not format the READMEs')
    process.exitCode = exitCode
  }
}

/**
 * Runs prettier on every README of the repo and gives its exit code. It is the bin file of prettier, run with node: no
 * shell is in between, so each glob reaches prettier as it is.
 */
async function formatReadmes(): Promise<number> {
  const { exitCode } = await runChild(
    process.execPath,
    [
      findPackageBin('prettier'),
      '--write',
      '--ignore-unknown',
      '--list-different',
      'README.md',
      'libs/*/README.md',
      'apps/*/README.md',
    ],
    { stdio: 'inherit' }
  )
  return exitCode
}

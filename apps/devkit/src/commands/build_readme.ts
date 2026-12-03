import { CheckFailedError } from '../lib/CheckFailedError'
import type { Logger } from '@bemoje/node/createLogger'
import { RepoRootFile } from '@bemoje/monorepo/RepoRootFile'
import { checkFailureToExitCode } from '../lib/checkFailureToExitCode'
import { findPackageBin } from '@bemoje/monorepo/findPackageBin'
import { getReadmeFiles } from '../lib/getReadmeFiles'
import { getRepoRootDirpath } from '@bemoje/monorepo/getRepoRootDirpath'
import { outputFileIfChanged } from '../lib/outputFileIfChanged'
import { renderReadme } from '../lib/renderReadme'
import { runChild } from '@bemoje/monorepo/runChild'

/**
 * The command `build-readme`: `buildReadme`, and when prettier fails the exit code that prettier gave. Nothing more is
 * printed for a failure than `buildReadme` has printed.
 */
export async function buildReadmeAction(_opts: unknown, { logger }: { logger: Logger }) {
  await checkFailureToExitCode(() => buildReadme(logger))
}

/**
 * Writes the root README.md from its template, then formats every README of the repo with prettier. It sets no exit
 * code.
 *
 * @param log - Where it prints: the file it wrote, and its `error`.
 * @throws {CheckFailedError} When prettier fails, after it has printed that. Its `exitCode` is the one prettier gave.
 * @throws {Error} When the README cannot be rendered, e.g. when there is no coverage summary.
 */
export async function buildReadme(log: Logger): Promise<void> {
  await outputFileIfChanged(RepoRootFile.readme, await renderReadme(log.warn), log)
  const exitCode = await formatReadmes(log)
  if (exitCode) {
    log.error('prettier could not format the READMEs')
    throw new CheckFailedError(`prettier could not format the READMEs (exit code ${exitCode}).`, exitCode)
  }
}

/**
 * Runs prettier on every README of the repo (`getReadmeFiles`) and gives its exit code. It is the bin file of
 * prettier, run with node: no shell is in between, so each path reaches prettier as it is. What prettier prints goes to the logger (to its `error`
 * from stderr), so that run as a task its lines have the task's name in front.
 */
async function formatReadmes(log: Logger): Promise<number> {
  const { exitCode } = await runChild(
    process.execPath,
    [
      findPackageBin('prettier'),
      '--write',
      '--ignore-unknown',
      '--list-different',
      ...getReadmeFiles(getRepoRootDirpath()),
    ],
    { onLine: (line, stream) => (stream === 'stdout' ? log.log(line) : log.error(line)) }
  )
  return exitCode
}

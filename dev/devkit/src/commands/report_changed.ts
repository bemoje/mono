import type { DevkitCommands } from '../lib/DevkitCommands'
import type { RunContext } from '@bemoje/cli/RunContext'
import type { RunContextOf } from '@bemoje/cli/RunContextOf'
import colors from 'ansi-colors'
import { getChangedFilesSinceLastCommit } from '../lib/test/getChangedFilesSinceLastCommit'
import { getChangedFilesSinceBaseCommit } from '../lib/test/getChangedFilesSinceBaseCommit'
import { getTestsRunForFiles } from '../lib/report/getTestsRunForFiles'
import { printReport } from '../lib/report/printReport'
import { testFilesOfRepo } from '../lib/test/testFilesOfRepo'

type Changed = { files: string[]; tests: string[] }

/**
 * `dk report changed`: prints the files changed since the last commit, or with `--since-push` the base commit
 * (`findBaseCommit`), and the tests that the gate runs for them (`getTestsRunForFiles`). With no base commit, no file is
 * listed and every test is, as `vitest prepush` runs them. With `--json`, `{ files, tests }`.
 */
export async function reportChangedAction({
  opts,
  logger,
}: RunContextOf<DevkitCommands['report']['commands']['changed']>): Promise<void> {
  const files = opts.sincePush ? await getChangedFilesSinceBaseCommit() : await getChangedFilesSinceLastCommit()
  printReport(logger, {
    data: await withTests(files, logger),
    isJson: opts.json,
    toText: render,
  })
}

async function withTests(files: string[] | undefined, logger: RunContext['logger']): Promise<Changed> {
  if (files === undefined) {
    logger.warn('No base commit: what changed is not known, so every test runs.')
    return { files: [], tests: await testFilesOfRepo() }
  }
  return { files, tests: await getTestsRunForFiles(files, logger) }
}

function render({ files, tests }: Changed): string {
  return [section('Changed', files), section('Tests', tests)].join('\n\n')
}

function section(title: string, paths: readonly string[]): string {
  return [
    `${colors.bold(title)} (${paths.length})`,
    ...paths.map((path) => {
      return `  ${path}`
    }),
  ].join('\n')
}

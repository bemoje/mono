import type { DevkitCommands } from '../lib/DevkitCommands'
import type { RunContextOf } from '@bemoje/cli/RunContextOf'
import colors from 'ansi-colors'
import { getChangedFilesSinceLastCommit } from '../lib/test/getChangedFilesSinceLastCommit'
import { getChangedFilesSinceLastPush } from '../lib/test/getChangedFilesSinceLastPush'
import { getTestsRunForFiles } from '../lib/report/getTestsRunForFiles'
import { printReport } from '../lib/report/printReport'
import { testFilesOfRepo } from '../lib/test/testFilesOfRepo'

type Changed = { files: string[]; tests: string[] }

/**
 * `dk report changed`: prints the files changed since the last commit, or with `--since-push` the last push, and the
 * tests that the gate runs for them (`getTestsRunForFiles`). With no upstream, no file is listed and every test is, as
 * `vitest prepush` runs them. With `--json`, `{ files, tests }`.
 */
export async function reportChangedAction({
  opts,
  logger,
}: RunContextOf<DevkitCommands['report']['commands']['changed']>): Promise<void> {
  printReport(logger, {
    data: await findChanged(Boolean(opts.sincePush), logger),
    isJson: opts.json,
    toText: render,
  })
}

async function findChanged(
  isSincePush: boolean,
  logger: RunContextOf<DevkitCommands['report']['commands']['changed']>['logger']
): Promise<Changed> {
  const files = isSincePush ? await getChangedFilesSinceLastPush() : await getChangedFilesSinceLastCommit()
  if (files === undefined) {
    logger.warn('No upstream branch: the last push is not known, so every test runs.')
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

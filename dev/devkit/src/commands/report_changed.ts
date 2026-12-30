import type { DevkitCommands } from '../lib/DevkitCommands'
import type { ReportedChanges } from '../lib/report/ReportedChanges'
import type { RunContextOf } from '@bemoje/cli/RunContextOf'
import colors from 'ansi-colors'
import { getChangedFilesSinceLastCommit } from '../lib/test/getChangedFilesSinceLastCommit'
import { getChangedFilesSinceBaseCommit } from '../lib/test/getChangedFilesSinceBaseCommit'
import { getReportedChanges } from '../lib/report/getReportedChanges'
import { printReport } from '../lib/report/printReport'

/**
 * `dk report changed`: prints the files changed since the last commit, or with `--since-push` the base commit, and the
 * tests that the gate runs for them. With no base commit, no file is listed and every test is, as `vitest prepush` runs
 * them. With `--json`, `{ files, tests }`.
 */
export async function reportChangedAction({
  opts,
  logger,
}: RunContextOf<DevkitCommands['report']['commands']['changed']>): Promise<void> {
  const files = opts.sincePush ? await getChangedFilesSinceBaseCommit() : await getChangedFilesSinceLastCommit()
  printReport(logger, {
    data: await getReportedChanges(files, logger),
    isJson: opts.json,
    toText: render,
  })
}

function render({ files, tests }: ReportedChanges): string {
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

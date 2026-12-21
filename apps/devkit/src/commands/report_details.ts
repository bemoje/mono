import type { DevkitCommands } from '../lib/DevkitCommands'
import type { RunContextOf } from '@bemoje/cli/RunContextOf'
import { countRepoReportFiles } from '@bemoje/monorepo/countRepoReportFiles'
import { createRepoReport } from '@bemoje/monorepo/createRepoReport'
import { printReport } from '../lib/printReport'
import { renderRepoReport } from '@bemoje/monorepo/renderRepoReport'

/**
 * `dk report details`: prints what the repo says of itself in its repo.config.ts and what follows from it, as devkit has it
 * (`createRepoReport`): every tag with what it means, its definition and the number of files of the
 * repo that have it, the tags devkit provides, the placeholders, the files git holds that no tag takes, the query of
 * the files of each tool and the config of vitest, the workspaces with their kind; and the files of each tool and those
 * that decide the result of the tests. The lists of files are counted, and listed with `files`. With `--json`, the report as JSON.
 * Each problem of the config it read is a warning first, and the report is printed all the same.
 */
export async function reportDetailsAction({
  opts,
  logger,
}: RunContextOf<DevkitCommands['report']['commands']['details']>): Promise<void> {
  const report = await createRepoReport()
  for (const { message } of report.problems) {
    logger.warn(message)
  }
  const isListed = !!opts.files
  printReport(logger, {
    data: report,
    isJson: opts.json,
    toText: (report) => {
      return renderRepoReport(report, { isListed })
    },
    toJson: (report) => {
      return isListed ? report : countRepoReportFiles(report)
    },
  })
}

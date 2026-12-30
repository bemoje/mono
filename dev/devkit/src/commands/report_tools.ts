import type { DevkitCommands } from '../lib/DevkitCommands'
import type { RunContextOf } from '@bemoje/cli/RunContextOf'
import { getReportedTools } from '../lib/report/getReportedTools'
import { loadRepoGlobs } from '../repo/config/loadRepoGlobs'
import { printReport } from '../lib/report/printReport'
import { renderReportedTools } from '../lib/report/renderReportedTools'

/** `dk report tools`: prints each tool with the query of its files and their number, and what runs the tests. */
export async function reportToolsAction({
  opts,
  logger,
}: RunContextOf<DevkitCommands['report']['commands']['tools']>): Promise<void> {
  for (const { message } of (await loadRepoGlobs()).problems) {
    logger.warn(message)
  }
  printReport(logger, { data: await getReportedTools(), isJson: opts.json, toText: renderReportedTools })
}

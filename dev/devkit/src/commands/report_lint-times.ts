import type { DevkitCommands } from '../lib/DevkitCommands'
import type { RunContextOf } from '@bemoje/cli/RunContextOf'
import { getLintTimesReport } from '../lib/report/getLintTimesReport'
import { printReport } from '../lib/report/printReport'
import { renderLintTimes } from '../lib/report/renderLintTimes'

/** `dk report lint-times`: lints every file with no cache and prints the rules that take the most time. */
export async function reportLintTimesAction({
  opts,
  logger,
}: RunContextOf<DevkitCommands['report']['commands']['lint-times']>): Promise<void> {
  printReport(logger, {
    data: await getLintTimesReport(),
    isJson: opts.json,
    toText: (report) => {
      return renderLintTimes(report, { isEveryRule: opts.all })
    },
  })
}

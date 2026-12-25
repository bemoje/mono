import type { DevkitCommands } from '../lib/DevkitCommands'
import type { RunContextOf } from '@bemoje/cli/RunContextOf'
import { formatTableForTerminal } from '@bemoje/node/formatTableForTerminal'
import { getLinesOfCode } from '../lib/report/getLinesOfCode'
import { printReport } from '../lib/report/printReport'

/** `dk report count-lines`: prints the files and lines of code of the repo by category (`getLinesOfCode`). */
export async function reportCountLinesAction({
  opts,
  logger,
}: RunContextOf<DevkitCommands['report']['commands']['count-lines']>): Promise<void> {
  printReport(logger, {
    data: await getLinesOfCode(),
    isJson: opts.json,
    toText: (counts) => {
      return `\n${formatTableForTerminal(
        Object.entries(counts).map(([fileType, { files, lines }]) => {
          return [fileType, String(files), String(lines)]
        }),
        ['file type', 'files', 'lines']
      )}`
    },
  })
}

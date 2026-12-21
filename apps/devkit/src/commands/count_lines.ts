import type { DevkitCommands } from '../lib/DevkitCommands'
import type { RunContextOf } from '@bemoje/cli/RunContextOf'
import { formatTableForTerminal } from '@bemoje/node/formatTableForTerminal'
import { getLinesOfCode } from '../lib/getLinesOfCode'
import { printReport } from '../lib/printReport'

export async function countLinesAction(ctx: RunContextOf<DevkitCommands['report']['commands']['count-lines']>) {
  printReport(ctx, await getLinesOfCode(), (counts) => {
    return `\n${formatTableForTerminal(
      Object.entries(counts).map(([fileType, { files, lines }]) => {
        return [fileType, String(files), String(lines)]
      }),
      ['file type', 'files', 'lines']
    )}`
  })
}

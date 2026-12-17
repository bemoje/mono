import type { DevkitCommands } from '../lib/DevkitCommands'
import type { RunContextOf } from '@bemoje/cli/RunContextOf'
import { formatTableForTerminal } from '@bemoje/node/formatTableForTerminal'
import { getLinesOfCode } from '../lib/getLinesOfCode'

export async function countLinesAction({
  logger: log,
}: RunContextOf<DevkitCommands['report']['commands']['count-lines']>) {
  const counts = await getLinesOfCode()
  log.log(
    `\n${formatTableForTerminal(
      Object.entries(counts).map(([k, v]) => {
        return [k, String(v.files), String(v.lines)]
      }),
      ['file type', 'files', 'lines']
    )}`
  )
}

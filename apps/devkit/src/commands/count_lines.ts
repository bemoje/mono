import type { ConsoleLike } from '@bemoje/cli/ConsoleLike'
import { formatTableForTerminal } from '@bemoje/node/formatTableForTerminal'
import { getLinesOfCode } from '../lib/getLinesOfCode'

export async function countLinesAction(_opts: unknown, { logger: log }: { logger: ConsoleLike }) {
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

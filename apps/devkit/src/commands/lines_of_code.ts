import type { Logger } from '@bemoje/node/createLogger'
import { formatTableForTerminal } from '@bemoje/node/formatTableForTerminal'
import { getLinesOfCode } from '../lib/getLinesOfCode'

export async function linesOfCodeAction(_opts: unknown, { logger: log }: { logger: Logger }) {
  const counts = await getLinesOfCode()
  log.info(
    `\n${formatTableForTerminal(
      Object.entries(counts).map(([k, v]) => [k, String(v.files), String(v.lines)]),
      ['file type', 'files', 'lines of code']
    )}`
  )
}

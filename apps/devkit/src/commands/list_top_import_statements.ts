import type { Logger } from '@bemoje/node'
import { topImports } from '../lib/topImports'

export async function listTopImportStatementsAction(
  n = '5000',
  _opts: unknown,
  { logger: log }: { logger: Logger }
) {
  const res = topImports(Number(n)).reverse()
  res.forEach((e) => log.info(e.count, e.code))
}

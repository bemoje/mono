import type { Logger } from '@bemoje/node/createLogger'
import { getAllImports } from '@bemoje/monorepo/getAllImports'
import { getTopImports } from '@bemoje/monorepo/getTopImports'

export async function listTopImportStatementsAction(
  n = '5000',
  _opts: unknown,
  { logger: log }: { logger: Logger }
) {
  const res = getTopImports(getAllImports(), Number(n)).reverse()
  res.forEach((e) => log.info(e.count, e.code))
}

import { getLibsImportStatements } from '../lib/importLibs'
import type { Logger } from '@mono/node'

export async function listImportStatementsAction(opts: object, { logger }: { logger: Logger }) {
  const arr = await getLibsImportStatements(opts, { logger })
  arr.forEach((statement) => {
    logger.log(statement)
  })
}

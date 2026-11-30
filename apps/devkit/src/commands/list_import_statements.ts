import type { Logger } from '@mono/node'
import { getLibsImportStatements } from '../lib/importLibs'

export async function listImportStatementsAction(opts: object, { logger }: { logger: Logger }) {
  const arr = await getLibsImportStatements({ logger })
  arr.forEach((statement) => {
    logger.log(statement)
  })
}

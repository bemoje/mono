import type { Logger } from '@bemoje/node/createLogger'
import { getLibsExports } from '@bemoje/monorepo/getLibsExports'

export async function listImportStatementsAction(opts: object, { logger }: { logger: Logger }) {
  for (const exports of getLibsExports().values()) {
    for (const exported of exports) {
      logger.log(`import { ${exported.name} } from '${exported.workspace.name}'`)
    }
  }
}

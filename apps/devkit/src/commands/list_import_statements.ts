import type { Logger } from '@mono/node'
import { getLibsExports } from '../lib/getLibsExports'

export async function listImportStatementsAction(opts: object, { logger }: { logger: Logger }) {
  for (const [lib, exports] of getLibsExports()) {
    for (const exported of exports) {
      logger.log(`import { ${exported.name} } from '@mono/${lib}'`)
    }
  }
}

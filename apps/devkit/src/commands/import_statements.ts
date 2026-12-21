import type { DevkitCommands } from '../lib/DevkitCommands'
import type { RunContextOf } from '@bemoje/cli/RunContextOf'
import { listLibImports } from '../lib/listLibImports'

export async function importStatementsAction({
  logger,
}: RunContextOf<DevkitCommands['report']['commands']['import-statements']>) {
  const lines = listLibImports().map(({ statement }) => {
    return statement
  })
  logger.log(`\n${lines.join('\n')}`)
}

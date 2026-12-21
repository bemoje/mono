import type { DevkitCommands } from '../lib/DevkitCommands'
import type { RunContextOf } from '@bemoje/cli/RunContextOf'
import { listLibImports } from '../lib/listLibImports'
import { printReport } from '../lib/printReport'

export async function importStatementsAction(
  ctx: RunContextOf<DevkitCommands['report']['commands']['import-statements']>
) {
  const statements = listLibImports().map(({ statement }) => {
    return statement
  })
  printReport(ctx, statements, (lines) => {
    return `\n${lines.join('\n')}`
  })
}

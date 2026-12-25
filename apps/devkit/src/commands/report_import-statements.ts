import type { DevkitCommands } from '../lib/DevkitCommands'
import type { RunContextOf } from '@bemoje/cli/RunContextOf'
import { listLibImports } from '@bemoje/monorepo/listLibImports'
import { printReport } from '../lib/report/printReport'

/** `dk report import-statements`: prints an import statement for each export of every lib (`listLibImports`). */
export async function reportImportStatementsAction({
  opts,
  logger,
}: RunContextOf<DevkitCommands['report']['commands']['import-statements']>): Promise<void> {
  const statements = listLibImports().map(({ statement }) => {
    return statement
  })
  printReport(logger, {
    data: statements,
    isJson: opts.json,
    toText: (lines) => {
      return `\n${lines.join('\n')}`
    },
  })
}

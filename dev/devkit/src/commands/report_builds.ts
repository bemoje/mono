import type { DevkitCommands } from '../lib/DevkitCommands'
import type { RunContextOf } from '@bemoje/cli/RunContextOf'
import { getReportedBuilds } from '../lib/report/getReportedBuilds'
import { printReport } from '../lib/report/printReport'
import { renderColumns } from '../lib/report/renderColumns'

/**
 * `dk report builds`: prints each lib and app that is not private, `'current'` when its finished build is of the files
 * as they are now, else `'not current'`. With `--json`, rows of `{ name, path, status }`.
 */
export async function reportBuildsAction({
  opts,
  logger,
}: RunContextOf<DevkitCommands['report']['commands']['builds']>): Promise<void> {
  printReport(logger, {
    data: getReportedBuilds(),
    isJson: opts.json,
    toText: (found) => {
      return renderColumns(
        found.map(({ name, path, status }) => {
          return [name, path, status]
        })
      ).join('\n')
    },
  })
}

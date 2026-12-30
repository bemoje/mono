import type { DevkitCommands } from '../lib/DevkitCommands'
import type { RunContextOf } from '@bemoje/cli/RunContextOf'
import { getReportedNpmVersions } from '../lib/report/getReportedNpmVersions'
import { printReport } from '../lib/report/printReport'
import { renderColumns } from '../lib/report/renderColumns'

/**
 * `dk report npm`: prints each lib and app that is not private with its version here, the latest on npm, and whether
 * they are the same, here is ahead or behind, or npm has no such package. With `--json`, the rows. Exits with 1 when npm
 * cannot be asked.
 */
export async function reportNpmAction({
  opts,
  logger,
}: RunContextOf<DevkitCommands['report']['commands']['npm']>): Promise<void> {
  const { rows, failures } = await getReportedNpmVersions()
  for (const failure of failures) {
    logger.error(failure)
    process.exitCode = 1
  }
  printReport(logger, {
    data: rows,
    isJson: opts.json,
    toText: (found) => {
      return renderColumns(
        found.map(({ name, version, npm, status }) => {
          return [name, version, npm ?? '-', status]
        })
      ).join('\n')
    },
  })
}

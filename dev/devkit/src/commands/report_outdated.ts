import type { DevkitCommands } from '../lib/DevkitCommands'
import type { RunContextOf } from '@bemoje/cli/RunContextOf'
import { getOutdatedDependencies } from '../lib/dependencies/getOutdatedDependencies'
import { printReport } from '../lib/report/printReport'
import { renderOutdatedDependencies } from '../lib/dependencies/renderOutdatedDependencies'
import { toOutdatedRows } from '../lib/report/toOutdatedRows'

/**
 * `dk report outdated`: prints the outdated dependencies of every workspace. With `--json`, the rows. Exits with 1 when
 * npm cannot be asked.
 */
export async function reportOutdatedAction({
  opts,
  logger,
}: RunContextOf<DevkitCommands['report']['commands']['outdated']>): Promise<void> {
  let outdated
  try {
    outdated = await getOutdatedDependencies()
  } catch (error) {
    logger.error((error as Error).message)
    process.exitCode = 1
    return
  }
  printReport(logger, {
    data: outdated,
    isJson: opts.json,
    toText: (found) => {
      return renderOutdatedDependencies(found).join('\n')
    },
    toJson: ({ dependencies }) => {
      return toOutdatedRows(dependencies)
    },
  })
}

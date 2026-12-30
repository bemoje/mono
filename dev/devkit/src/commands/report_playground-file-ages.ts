import type { DevkitCommands } from '../lib/DevkitCommands'
import { PLAYGROUND_SRC } from '../repo/workspaces/PLAYGROUND_SRC'
import type { RunContextOf } from '@bemoje/cli/RunContextOf'
import { formatTableForTerminal } from '@bemoje/node/formatTableForTerminal'
import fs from 'fs-extra'
import { getPlaygroundFileAges } from '../lib/report/getPlaygroundFileAges'
import { printReport } from '../lib/report/printReport'
import upath from 'upath'

/** `dk report playground-file-ages`: prints the files of the playground with their ages in days. */
export async function reportPlaygroundFileAgesAction({
  opts,
  logger,
}: RunContextOf<DevkitCommands['report']['commands']['playground-file-ages']>): Promise<void> {
  warnOfWhatIsMissing(logger)
  printReport(logger, {
    data: await getPlaygroundFileAges(),
    isJson: opts.json,
    toText: (ages) => {
      return `\n${formatTableForTerminal(
        ages.map(({ filepath, age }) => {
          return [filepath, String(age)]
        }),
        ['file', 'age in days']
      )}`
    },
  })
}

function warnOfWhatIsMissing(logger: { warn: (message: string) => void }): void {
  if (!fs.existsSync(PLAYGROUND_SRC)) {
    logger.warn(`There is no ${PLAYGROUND_SRC}: no file to list.`)
  } else if (!fs.existsSync(upath.join(PLAYGROUND_SRC, '.git'))) {
    logger.warn(`${PLAYGROUND_SRC} has no git repo of its own: the ages leave its history out.`)
  }
}

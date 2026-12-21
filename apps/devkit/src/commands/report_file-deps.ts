import type { DevkitCommands } from '../lib/DevkitCommands'
import type { RunContextOf } from '@bemoje/cli/RunContextOf'
import { createFileDepsReport } from '@bemoje/monorepo/createFileDepsReport'
import { printReport } from '../lib/printReport'
import { renderTree } from '@bemoje/monorepo/renderTree'

/**
 * `dk report file-deps <filepaths...>`: prints what the imports of the files lead to, and the files that import
 * them (`createFileDepsReport`).
 */
export async function reportFileDepsAction({
  args,
  opts,
  logger,
}: RunContextOf<DevkitCommands['report']['commands']['file-deps']>): Promise<void> {
  const [filepaths] = args
  printReport(logger, { data: await createFileDepsReport(filepaths), isJson: opts.json, toText: renderTree })
}

import type { DevkitCommands } from '../lib/DevkitCommands'
import type { RunContextOf } from '@bemoje/cli/RunContextOf'
import { getMostImportedFiles } from '../lib/report/getMostImportedFiles'
import { printReport } from '../lib/report/printReport'

/**
 * `dk report imported-files [n]`: prints the `n` files of the repo that are imported most, each with how often
 * (`getMostImportedFiles`).
 */
export async function reportImportedFilesAction({
  args,
  opts,
  logger,
}: RunContextOf<DevkitCommands['report']['commands']['imported-files']>): Promise<void> {
  const [n] = args
  // Text: the most imported file last, where the eye ends.
  printReport(logger, {
    data: await getMostImportedFiles(Number(n)),
    isJson: opts.json,
    toText: (files) => {
      return [...files]
        .reverse()
        .map(({ file, count }) => {
          return `${count} ${file}`
        })
        .join('\n')
    },
  })
}

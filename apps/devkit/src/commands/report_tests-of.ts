import type { DevkitCommands } from '../lib/DevkitCommands'
import type { RunContextOf } from '@bemoje/cli/RunContextOf'
import { getTestsRunForFiles } from '../lib/report/getTestsRunForFiles'
import { printReport } from '../lib/report/printReport'
import upath from 'upath'

/**
 * `dk report tests-of <files...>`: prints the tests that run for a change to the files, one a line, as `vitest
 * precommit` chooses them (`getTestsRunForFiles`). With `--json`, the paths.
 */
export async function reportTestsOfAction({
  args,
  opts,
  logger,
}: RunContextOf<DevkitCommands['report']['commands']['tests-of']>): Promise<void> {
  const [files] = args
  const tests = await getTestsRunForFiles(files.map(upath.normalize), logger)
  printReport(logger, {
    data: tests,
    isJson: opts.json,
    toText: (paths) => {
      return paths.join('\n')
    },
  })
}

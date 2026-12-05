import { choosePathsForToolCommandLine } from '../lib/choosePathsForToolCommandLine'
import { defineTask } from '@bemoje/tasks/defineTask'
import { describeFailedRun } from '../lib/describeFailedRun'
import { repoGlobsOf } from '../lib/repoGlobs'
import { runNpmBin } from '@bemoje/run/runNpmBin'
import { withTaskCode } from '../lib/withTaskCode'

/**
 * vitest, started as the program itself (its `bin`), once: runs the test files that a change affects, those that
 * changed and those that import a changed file, directly or through others. All of them when everything is to be run.
 * Every argument vitest gets is here.
 */
export const test = defineTask({
  name: 'test',
  description:
    'Run the tests with vitest that a change affects: the changed tests and those that import a changed file.',
  inputFiles: ({ root }) => repoGlobsOf(root).tests.files,
  configFiles: withTaskCode(import.meta.url, (root) => repoGlobsOf(root).tests.config),
  granularity: 'related',
  isSafeToKill: true,
  timeoutMs: 20 * 60_000,
  run: async ({ root, log, stopSignal, isEverything, files }) => {
    // Given no path, vitest runs every test
    const chosen = choosePathsForToolCommandLine(files, isEverything)
    if (!chosen) {
      return
    }
    // A dot for each test, and the output of the tests that fail only
    const args = ['--cache', '--reporter=dot', '--silent=passed-only', '--run']
    log.log(`vitest ${args.join(' ')}${chosen.said}`)

    const result = await runNpmBin('vitest', [...args, ...chosen.paths], {
      cwd: root,
      cancelSignal: stopSignal,
      reject: false,
      onLine: log.line,
    })
    if (result.failed) {
      throw new Error(`vitest ${describeFailedRun(result)}`)
    }
  },
})

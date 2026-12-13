import { choosePathsForToolCommandLine } from '../lib/choosePathsForToolCommandLine'
import { defineTask } from '@bemoje/tasks/defineTask'
import { describeFailedRun } from '../lib/describeFailedRun'
import { repoGlobsOf } from '../lib/repoGlobs'
import { runNpmBin } from '@bemoje/run/runNpmBin'
import { withTaskCode } from '../lib/withTaskCode'

/**
 * vitest, started as the program itself (its `bin`), once: runs the test files that a change affects, those that
 * changed and those that import a changed file, directly or through others. All of them when everything is to be run.
 * Every argument vitest gets is here, but those given after `--` (`toolArgs`).
 */
export const test = defineTask({
  name: 'test',
  alias: 't',
  summary: 'Run the tests that a change affects, with vitest.',
  description: [
    'The changed tests and those that import a changed file.',
    'A test that reads files of the repo without importing them names them in a line at its top, `// @reads <glob> ...`, followed by a blank line: it runs again when one of them changes.',
  ],
  inputFiles: ({ root }) => {
    return repoGlobsOf(root).tests.files
  },
  configFiles: withTaskCode(import.meta.url, (root) => {
    return repoGlobsOf(root).tests.config
  }),
  granularity: 'related',
  isSafeToKill: true,
  timeoutMs: 20 * 60_000,
  takesToolArgs: true,
  run: async ({ root, log, stopSignal, isEverything, files, toolArgs }) => {
    // Given no path, vitest runs every test
    const chosen = choosePathsForToolCommandLine(files, isEverything)
    if (!chosen) {
      return
    }
    // A dot for each test; vitest.config.ts says the rest (the cache, and that only a failing test prints)
    const args = ['--reporter=agent', '--run', ...toolArgs]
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

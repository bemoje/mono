import { defineTask } from '@bemoje/tasks/defineTask'
import { describeFailedRun } from '../lib/describeFailedRun'
import { repoGlobsOf } from '../lib/repoGlobs'
import { runNpmBin } from '@bemoje/run/runNpmBin'
import { withTaskCode } from '../lib/withTaskCode'

/**
 * vitest, started as the program itself (its `bin`): all the tests, with coverage, which it writes to .dist/coverage.
 * Every argument vitest gets is here, but those given after `--` (`toolArgs`).
 */
export const testCoverage = defineTask({
  name: 'test-coverage',
  alias: 'cov',
  summary: 'Run all the tests with coverage, with vitest.',
  description: 'Writes the report to .dist/coverage.',
  // The tests, and the files whose coverage it counts (before what the coverage leaves out: the tests import those too)
  inputFiles: ({ root }) => {
    const { tests, coverage } = repoGlobsOf(root)
    const isTaken = (glob: string) => !glob.startsWith('!')
    return [
      ...tests.files.filter(isTaken),
      ...coverage.filter(isTaken),
      ...tests.files.filter((glob) => !isTaken(glob)),
    ]
  },
  // It runs every test, so what any test reads while it runs too
  configFiles: withTaskCode(import.meta.url, (root) => {
    const { tests, testReads } = repoGlobsOf(root)
    return [...tests.config, ...new Set(Object.values(testReads).flat())]
  }),
  outputFiles: ({ root }) => [`${repoGlobsOf(root).coverageReport}/**`],
  timeoutMs: 30 * 60_000,
  takesToolArgs: true,
  run: async ({ root, log, stopSignal, toolArgs }) => {
    // Every test; vitest.config.ts says the rest (the cache, and that only a failing test prints)
    const args = ['--reporter=agent', '--coverage', '--run', ...toolArgs]
    log.log(`vitest ${args.join(' ')}`)

    const result = await runNpmBin('vitest', args, {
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

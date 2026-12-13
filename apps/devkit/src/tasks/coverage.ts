import { defineTask } from '@bemoje/tasks/defineTask'
import { describeFailedRun } from '../lib/describeFailedRun'
import { repoGlobsOf } from '../lib/repoGlobs'
import { runNpmBin } from '@bemoje/run/runNpmBin'
import { taskLogger } from '../lib/taskLogger'
import { withTaskCode } from '../lib/withTaskCode'

/**
 * vitest, started as the program itself (its `bin`): all the tests, with coverage, which it writes to .dist/coverage.
 * Then `checkCoverage`: every file that the run covers is covered in full. Every argument vitest gets is here, but
 * those given after `--` (`toolArgs`): a run given them covers only what they leave in, so it is not checked.
 */
export const coverage = defineTask({
  name: 'coverage',
  alias: 'cov',
  summary: 'Run all the tests with coverage, and check that every file is covered in full.',
  description: 'Writes the report to .dist/coverage.',
  // The tests, and the files whose coverage it counts (before what the coverage leaves out: the tests import those too)
  inputFiles: ({ root }) => {
    const { tests, coverage } = repoGlobsOf(root)
    const isTaken = (glob: string) => {
      return !glob.startsWith('!')
    }
    return [
      ...tests.files.filter(isTaken),
      ...coverage.filter(isTaken),
      ...tests.files.filter((glob) => {
        return !isTaken(glob)
      }),
    ]
  },
  // It runs every test, so what any test reads while it runs too
  configFiles: withTaskCode(import.meta.url, (root) => {
    const { tests, testReads } = repoGlobsOf(root)
    return [...tests.config, ...new Set(Object.values(testReads).flat())]
  }),
  outputFiles: ({ root }) => {
    return [`${repoGlobsOf(root).coverageReport}/**`]
  },
  timeoutMs: 30 * 60_000,
  takesToolArgs: true,
  run: async ({ root, log, stopSignal, toolArgs }) => {
    // Every test; vitest.config.ts says the rest (the cache, and that only a failing test prints)
    const args = ['--reporter=agent', '--coverage', '--run', '--bail', '1', ...toolArgs]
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
    if (toolArgs.length > 0) {
      log.log('Not checked: arguments for vitest were given.')
      return
    }
    const { checkCoverage } = await import('../commands/missing_coverage_files')
    await checkCoverage(taskLogger(log))
  },
})

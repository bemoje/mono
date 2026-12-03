import { defineTask } from '@bemoje/tasks/defineTask'
import { repoGlobsOf } from '../lib/repoGlobs'
import { runYarnForTask } from '../lib/runYarnForTask'
import { withTaskCode } from '../lib/withTaskCode'

/** `yarn test-coverage`: all the tests, with coverage, which it writes to .dist/coverage. */
export const testCoverage = defineTask({
  name: 'test-coverage',
  description: 'Run all the tests with coverage (yarn test-coverage), and write the report to .dist/coverage.',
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
  run: (context) => runYarnForTask(['test-coverage'], context),
})

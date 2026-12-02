import { REPO_GLOBS } from '../lib/repoGlobs'
import { defineTask } from '@bemoje/tasks/defineTask'
import { runYarnForTask } from '../lib/runYarnForTask'
import { withTaskCode } from '../lib/withTaskCode'

/** `yarn test-coverage`: all the tests, with coverage, which it writes to .dist/coverage. */
export const testCoverage = defineTask({
  name: 'test-coverage',
  description: 'Run all the tests with coverage (yarn test-coverage), and write the report to .dist/coverage.',
  // The tests and the files they cover
  inputFiles: ['{libs,apps}/*/{src,examples}/**/*.ts', '!apps/playground/**'],
  configFiles: withTaskCode(import.meta.url, REPO_GLOBS.testConfig),
  outputFiles: ['.dist/coverage/**'],
  timeoutMs: 30 * 60_000,
  run: (context) => runYarnForTask(['test-coverage'], context),
})

import { defineTask } from '@bemoje/tasks/defineTask'
import { taskLogger } from '../lib/taskLogger'
import { testCoverage } from './testCoverage'
import { withTaskCode } from '../lib/withTaskCode'

/** `checkCoverage`: every file that the coverage run covers is covered in full. After the coverage run. */
export const missingCoverageFiles = defineTask({
  name: 'missing-coverage-files',
  description: 'Check that the last coverage run covered every file in full (devkit missing-coverage-files).',
  dependsOn: [testCoverage],
  inputFiles: ['.dist/coverage/coverage-summary.json'],
  // Where the summary is: the `reportsDirectory` of vitest.config.js
  configFiles: withTaskCode(import.meta.url, ['vitest.config.js']),
  isSafeToKill: true,
  run: async ({ log }) => {
    const { checkCoverage } = await import('../commands/missing_coverage_files')
    await checkCoverage({ check: true }, taskLogger(log))
  },
})

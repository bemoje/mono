import { defineTask } from '@bemoje/tasks/defineTask'
import { repoGlobsOf } from '../lib/repoGlobs'
import { taskLogger } from '../lib/taskLogger'
import { testCoverage } from './testCoverage'
import { withTaskCode } from '../lib/withTaskCode'

/** `checkCoverage`: every file that the coverage run covers is covered in full. After the coverage run. */
export const missingCoverageFiles = defineTask({
  name: 'missing-coverage-files',
  description: 'Check that the last coverage run covered every file in full (devkit missing-coverage-files).',
  dependsOn: [testCoverage],
  inputFiles: ({ root }) => [repoGlobsOf(root).coverageSummary],
  // Where the summary is: the `reportsDirectory` of the config of vitest
  configFiles: withTaskCode(import.meta.url, (root) => repoGlobsOf(root).tests.config),
  isSafeToKill: true,
  run: async ({ log }) => {
    const { checkCoverage } = await import('../commands/missing_coverage_files')
    await checkCoverage({ check: true }, taskLogger(log))
  },
})

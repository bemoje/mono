import { defineTask } from '@bemoje/tasks/defineTask'
import { fixDashChars } from './fixDashChars'
import { repoGlobsOf } from '../lib/repoGlobs'
import { taskLogger } from '../lib/taskLogger'
import { withTaskCode } from '../lib/withTaskCode'

/**
 * Writes the index.ts and index.test.ts of every lib, and the `exports` of its package.json, from the files of its src
 * folder. The index of a lib depends on every file of the lib, so it runs on all of them.
 */
export const fixIndexTs = defineTask({
  name: 'fix-index-ts',
  description: 'Write the index.ts, index.test.ts and package.json exports of every lib from its files.',
  dependsOn: [fixDashChars],
  inputFiles: ({ root }) => ['libs/*/src/**/*.ts', ...repoGlobsOf(root).libPackageJsons],
  configFiles: withTaskCode(import.meta.url, []),
  outputFiles: ({ root }) => [
    'libs/*/src/index.ts',
    'libs/*/src/index.test.ts',
    ...repoGlobsOf(root).libPackageJsons,
  ],
  run: async ({ log }) => {
    const { fixIndexTsAction } = await import('../commands/fix_index_ts')
    await fixIndexTsAction([], {}, { logger: taskLogger(log) })
  },
})

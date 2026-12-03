import { defineTask } from '@bemoje/tasks/defineTask'
import { fixDashChars } from './fixDashChars'
import { repoGlobsOf } from '../lib/repoGlobs'
import { taskLogger } from '../lib/taskLogger'
import { withTaskCode } from '../lib/withTaskCode'

/**
 * Writes the src/index.ts and src/tests/index.test.ts of every lib, and the `exports` of its package.json, from the
 * files directly in its src/ and src/types/ folders, and removes the old src/index.test.ts. The index of a lib depends
 * on every one of those files, so it runs on all of them; a file in another folder of src/ is internal to the lib, and
 * no input.
 */
export const fixIndexTs = defineTask({
  name: 'fix-index-ts',
  description:
    'Write the index.ts, its test and the package.json exports of every lib from its src/ and src/types/.',
  dependsOn: [fixDashChars],
  inputFiles: ({ root }) => [...repoGlobsOf(root).libExportFiles, ...repoGlobsOf(root).libPackageJsons],
  configFiles: withTaskCode(import.meta.url, []),
  outputFiles: ({ root }) => [...repoGlobsOf(root).libIndexFiles, ...repoGlobsOf(root).libPackageJsons],
  run: async ({ log }) => {
    const { fixIndexTsAction } = await import('../commands/fix_index_ts')
    await fixIndexTsAction([], {}, { logger: taskLogger(log) })
  },
})

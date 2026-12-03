import { defineTask } from '@bemoje/tasks/defineTask'
import { fixDashChars } from './fixDashChars'
import { fixEmptyFiles } from './fixEmptyFiles'
import { install } from './install'
import { repoGlobsOf } from '../lib/repoGlobs'
import { taskLogger } from '../lib/taskLogger'
import { withTaskCode } from '../lib/withTaskCode'

/**
 * Fails when the src/index.ts and src/tests/index.test.ts of a lib, or the `exports` of its package.json, are not as
 * the files directly in its src/ and src/types/ folders make them, or the old src/index.test.ts is there. With fix, it
 * writes them and removes the old one. The index of a lib depends on every one of those files, so it runs on all of
 * them; a file in another folder of src/ is internal to the lib, and no input.
 */
export const fixIndexTs = defineTask({
  name: 'fix-index-ts',
  description:
    'Fail when the index.ts, its test or the package.json exports of a lib are not as its src/ and src/types/ make them; with --fix, write them.',
  inputFiles: ({ root }) => [...repoGlobsOf(root).libExportFiles, ...repoGlobsOf(root).libPackageJsons],
  configFiles: withTaskCode(import.meta.url, []),
  fixable: {
    outputFiles: ({ root }) => [...repoGlobsOf(root).libIndexFiles, ...repoGlobsOf(root).libPackageJsons],
    after: [install, fixEmptyFiles, fixDashChars],
  },
  run: async ({ log, isFix }) => {
    const { fixIndexTsAction } = await import('../commands/fix_index_ts')
    await fixIndexTsAction([], { isFix }, { logger: taskLogger(log) })
  },
})

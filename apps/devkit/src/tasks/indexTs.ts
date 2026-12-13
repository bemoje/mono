import { dashChars } from './dashChars'
import { defineTask } from '@bemoje/tasks/defineTask'
import { emptyFiles } from './emptyFiles'
import { install } from './install'
import { prettier } from './prettier'
import { repoGlobsOf } from '../lib/repoGlobs'
import { taskLogger } from '../lib/taskLogger'
import { withTaskCode } from '../lib/withTaskCode'

/**
 * Fails when the src/index.ts and src/tests/index.test.ts of a lib, or the `exports` of its package.json, are not as
 * the files directly in its src/ and src/types/ folders make them, or the old src/index.test.ts is there. With fix, it
 * writes them and removes the old one. It also fails a file of another folder of src/ that exports more than its own
 * name. It reads every file of src/, so it runs on all of them.
 */
export const indexTs = defineTask({
  name: 'index-ts',
  alias: 'its',
  summary: 'Fail when the index.ts or the exports of a lib are out of date.',
  description: [
    'The index.ts, its test and the package.json exports of a lib are as its src/ and src/types/ make them.',
    'With --fix, write them.',
  ],
  inputFiles: ({ root }) => {
    return [...repoGlobsOf(root).libExportFiles, ...repoGlobsOf(root).libPackageJsons]
  },
  configFiles: withTaskCode(import.meta.url, []),
  // Without fix it only reads
  isSafeToKill: true,
  fixable: {
    outputFiles: ({ root }) => {
      return [...repoGlobsOf(root).libIndexFiles, ...repoGlobsOf(root).libPackageJsons]
    },
    after: [install, prettier, emptyFiles, dashChars],
  },
  run: async ({ log, isFix }) => {
    const { fixIndexTs } = await import('../commands/fix_index_ts')
    await fixIndexTs({ isFix }, { logger: taskLogger(log) })
  },
})

import { defineTask } from '@bemoje/tasks/defineTask'
import { repoGlobsOf } from '../lib/repoGlobs'
import { taskLogger } from '../lib/taskLogger'
import { withTaskCode } from '../lib/withTaskCode'

/**
 * `checkTsdoc`: every named export of the libs has TSDoc and a file of its own. An export of one lib may be declared
 * in another, so it runs on all of them.
 */
export const missingTsdocFiles = defineTask({
  name: 'missing-tsdoc-files',
  alias: 'mtf',
  summary: 'Check that every export of the libs has TSDoc and a file of its own.',
  inputFiles: ({ root }) => {
    return [
      ...repoGlobsOf(root).libSourceFiles,
      ...repoGlobsOf(root).libPackageJsons,
      ...repoGlobsOf(root).gitIgnored,
    ]
  },
  configFiles: withTaskCode(import.meta.url, (root) => {
    return repoGlobsOf(root).typescript.config
  }),
  isSafeToKill: true,
  run: async ({ log }) => {
    const { checkTsdoc } = await import('../commands/missing_tsdoc_files')
    await checkTsdoc(taskLogger(log))
  },
})

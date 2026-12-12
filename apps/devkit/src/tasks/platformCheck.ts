import { defineTask } from '@bemoje/tasks/defineTask'
import { repoGlobsOf } from '../lib/repoGlobs'
import { taskLogger } from '../lib/taskLogger'
import { withTaskCode } from '../lib/withTaskCode'

/**
 * `checkPlatforms`: each lib declared neutral reaches nothing of node. The verdict for a lib depends on the libs and
 * packages it imports, so it runs on all of them.
 */
export const platformCheck = defineTask({
  name: 'platform-check',
  alias: 'pfc',
  summary: 'Check that the platform-neutral libs reach nothing of node.',
  description: 'Warns for each lib that declares no platform.',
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
    const { checkPlatforms } = await import('../commands/platform_check')
    await checkPlatforms(taskLogger(log))
  },
})

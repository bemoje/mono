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
  description: [
    'Fails on a lib declared neutral (see Platform in the README) that is tied to node. Warns for each lib that declares no platform.',
    'Fails also on config that devkit reads and that other commands leave out, with a warning: a key it does not know, a value of the wrong form.',
    'And on the files of the repo by their tags: a file git holds that is tagged temp, or that no tag of repo.config.ts takes; a path that a tag names where nothing is (unless .gitignore leaves it out, as the file of one machine), or a place of a tag that holds no file.',
  ],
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

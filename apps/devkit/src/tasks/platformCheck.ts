import { REPO_GLOBS } from '../lib/repoGlobs'
import { defineTask } from '@bemoje/tasks/defineTask'
import { taskLogger } from '../lib/taskLogger'
import { withTaskCode } from '../lib/withTaskCode'

/**
 * `checkPlatforms`: each lib declared neutral reaches nothing of node. The verdict for a lib depends on the libs and
 * packages it imports, so it runs on all of them.
 */
export const platformCheck = defineTask({
  name: 'platform-check',
  description: 'Check that the libs declared platform-neutral reach nothing of node (devkit platform-check).',
  inputFiles: ['libs/*/src/**/*.{ts,tsx,mts,cts}', 'libs/*/package.json', ...REPO_GLOBS.gitIgnored],
  configFiles: withTaskCode(import.meta.url, [
    'tsconfig.json',
    'tsconfig.paths.json',
    'package.json',
    'yarn.lock',
  ]),
  isSafeToKill: true,
  run: async ({ log }) => {
    const { checkPlatforms } = await import('../commands/platform_check')
    await checkPlatforms(taskLogger(log))
  },
})

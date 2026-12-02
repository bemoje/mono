import { REPO_GLOBS } from '../lib/repoGlobs'
import { defineTask } from '@bemoje/tasks/defineTask'
import { taskLogger } from '../lib/taskLogger'
import { withTaskCode } from '../lib/withTaskCode'

/**
 * `checkTsdoc`: every named export of the libs has TSDoc and a file of its own. An export of one lib may be declared
 * in another, so it runs on all of them.
 */
export const missingTsdocFiles = defineTask({
  name: 'missing-tsdoc-files',
  description: 'Check that every export of the libs has TSDoc and a file of its own (devkit missing-tsdoc-files).',
  inputFiles: ['libs/*/src/**/*.{ts,tsx,mts,cts}', 'libs/*/package.json', ...REPO_GLOBS.gitIgnored],
  configFiles: withTaskCode(import.meta.url, [
    'tsconfig.json',
    'tsconfig.paths.json',
    'package.json',
    'yarn.lock',
  ]),
  isSafeToKill: true,
  run: async ({ log }) => {
    const { checkTsdoc } = await import('../commands/missing_tsdoc_files')
    await checkTsdoc(taskLogger(log))
  },
})

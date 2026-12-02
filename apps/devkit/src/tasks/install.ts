import { REPO_GLOBS } from '../lib/repoGlobs'
import { defineTask } from '@bemoje/tasks/defineTask'
import { runYarnForTask } from '../lib/runYarnForTask'
import { withTaskCode } from '../lib/withTaskCode'

/** `yarn install`: it installs what the package.json files ask for, and may write yarn.lock. */
export const install = defineTask({
  name: 'install',
  description: 'Install the packages (yarn install), which may update yarn.lock.',
  inputFiles: [...REPO_GLOBS.packageJsons, 'yarn.lock'],
  configFiles: withTaskCode(import.meta.url, ['.yarnrc.yml', '.env.yarn']),
  // The install state changes with what is installed: when it is gone (node_modules was removed), it runs again
  outputFiles: ['yarn.lock', '.yarn/install-state.gz'],
  timeoutMs: 10 * 60_000,
  run: (context) => runYarnForTask(['install'], context),
})

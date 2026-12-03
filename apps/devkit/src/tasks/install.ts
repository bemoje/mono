import { RepoRootFile } from '@bemoje/monorepo/RepoRootFile'
import { defineTask } from '@bemoje/tasks/defineTask'
import { repoGlobsOf } from '../lib/repoGlobs'
import { runInstallForTask } from '../lib/runForTask'
import { withTaskCode } from '../lib/withTaskCode'

/**
 * `yarn install --immutable`: it installs from yarn.lock as it is, and fails when the package.json files ask for
 * something else. With fix, `yarn install`: it installs what they ask for, and may write yarn.lock.
 */
export const install = defineTask({
  name: 'install',
  description:
    'Install the packages from yarn.lock as it is (yarn install --immutable); with --fix, update yarn.lock (yarn install).',
  inputFiles: ({ root }) => [...repoGlobsOf(root).packageJsons, RepoRootFile.lockfile],
  configFiles: withTaskCode(import.meta.url, (root) => repoGlobsOf(root).globsOf('yarn')),
  // yarn.lock is named also without fix, when it is left as it is: it stands for what is installed, so every task that
  // uses the installed packages reads it and runs after this one. The install state changes with what is installed:
  // when it is gone (node_modules was removed), it runs again
  outputFiles: [RepoRootFile.lockfile, RepoRootFile.installState],
  fixable: {},
  timeoutMs: 5 * 60_000,
  granularity: 'whole',
  run: (context) => runInstallForTask(context, { frozen: !context.isFix }),
})

import { RepoRootFile } from '@bemoje/monorepo/RepoRootFile'
import { defineTask } from '@bemoje/tasks/defineTask'
import { describeFailedRun } from '../lib/describeFailedRun'
import { getPackageManager } from '@bemoje/monorepo/getPackageManager'
import { repoGlobsOf } from '../lib/repoGlobs'
import { runInstall } from '@bemoje/monorepo/runInstall'
import { withTaskCode } from '../lib/withTaskCode'

/**
 * The install of the package manager of the repo (`runInstall`), frozen: it installs from the lock file as it is, and
 * fails when the package.json files ask for something else (`yarn install --immutable`). With fix, it installs what
 * they ask for, and may write the lock file (`yarn install`).
 */
export const install = defineTask({
  name: 'install',
  alias: 'i',
  summary: 'Install the packages from yarn.lock as it is.',
  description: ['Runs yarn install --immutable.', 'With --fix, update yarn.lock (yarn install).'],
  inputFiles: ({ root }) => {
    return [...repoGlobsOf(root).packageJsons, RepoRootFile.lockfile]
  },
  configFiles: withTaskCode(import.meta.url, (root) => {
    return repoGlobsOf(root).globsOf('yarn')
  }),
  // yarn.lock is named also without fix, when it is left as it is: it stands for what is installed, so every task that
  // uses the installed packages reads it and runs after this one. The install state changes with what is installed:
  // when it is gone (node_modules was removed), it runs again
  outputFiles: [RepoRootFile.lockfile, RepoRootFile.installState],
  fixable: {},
  timeoutMs: 5 * 60_000,
  granularity: 'whole',
  run: async ({ root, log, stopSignal, isFix }) => {
    const frozen = !isFix
    const typed = getPackageManager(root).install({ frozen }).typed
    log.log(typed)

    const result = await runInstall({
      frozen,
      cwd: root,
      cancelSignal: stopSignal,
      reject: false,
      onLine: log.line,
    })
    if (result.failed) {
      throw new Error(`${typed} ${describeFailedRun(result)}`)
    }
  },
})

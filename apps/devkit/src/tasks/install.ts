import { RepoRootFile } from '@bemoje/monorepo/RepoRootFile'
import { defineTask } from '@bemoje/tasks/defineTask'
import { repoGlobsOf } from '../lib/repoGlobs'
import { runYarnForTask } from '../lib/runYarnForTask'
import { withTaskCode } from '../lib/withTaskCode'

/** `yarn install`: it installs what the package.json files ask for, and may write yarn.lock. */
export const install = defineTask({
  name: 'install',
  description: 'Install the packages (yarn install), which may update yarn.lock.',
  inputFiles: ({ root }) => [...repoGlobsOf(root).packageJsons, RepoRootFile.lockfile],
  configFiles: withTaskCode(import.meta.url, (root) => repoGlobsOf(root).configFiles.yarn ?? []),
  // The install state changes with what is installed: when it is gone (node_modules was removed), it runs again
  outputFiles: [RepoRootFile.lockfile, RepoRootFile.installState],
  timeoutMs: 10 * 60_000,
  run: (context) => runYarnForTask(['install'], context),
})

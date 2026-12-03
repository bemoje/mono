import { RepoRootFile } from '@bemoje/monorepo/RepoRootFile'
import { defineTask } from '@bemoje/tasks/defineTask'
import { repoGlobsOf } from '../lib/repoGlobs'
import { runYarnForTask } from '../lib/runYarnForTask'
import { withTaskCode } from '../lib/withTaskCode'

/**
 * `yarn install --immutable`: it installs from yarn.lock as it is, and fails when the package.json files ask for
 * something else (`--frozen-lockfile` is a deprecated name of it).
 */
export const installFrozen = defineTask({
  name: 'install-frozen',
  description:
    'Install the packages from yarn.lock as it is (yarn install --immutable), and fail when it is not current.',
  inputFiles: ({ root }) => [...repoGlobsOf(root).packageJsons, RepoRootFile.lockfile],
  configFiles: withTaskCode(import.meta.url, (root) => repoGlobsOf(root).configFiles.yarn ?? []),
  // It leaves yarn.lock as it is. yarn.lock is named here because it stands for what is installed: every task that
  // uses the installed packages reads it, and so runs after this one, as it runs after `install`.
  outputFiles: [RepoRootFile.lockfile, RepoRootFile.installState],
  timeoutMs: 10 * 60_000,
  run: (context) => runYarnForTask(['install', '--immutable'], context),
})

import { RepoRootFile } from '@bemoje/monorepo/RepoRootFile'
import { defineTask } from '@bemoje/tasks/defineTask'
import { fixWorkspaceImports } from './fixWorkspaceImports'
import { repoGlobsOf } from '../lib/repoGlobs'
import { taskLogger } from '../lib/taskLogger'
import { withTaskCode } from '../lib/withTaskCode'

/**
 * Adds to the package.json of each lib and app the packages that its code imports and it does not list, with `yarn
 * workspace <name> add`. It follows the imports of every entry point through the whole repo, so it runs on all of
 * them.
 */
export const fixMissingDependencies = defineTask({
  name: 'fix-missing-dependencies',
  description: 'Add the packages that the code of a lib or app imports to its package.json (yarn add).',
  dependsOn: [fixWorkspaceImports],
  inputFiles: ({ root }) => [
    ...repoGlobsOf(root).sourceFiles,
    ...repoGlobsOf(root).packageJsons,
    RepoRootFile.lockfile,
    ...repoGlobsOf(root).notTests,
    ...repoGlobsOf(root).gitIgnored,
  ],
  configFiles: withTaskCode(import.meta.url, (root) => repoGlobsOf(root).typescript.config),
  // What `yarn add` writes
  outputFiles: ({ root }) => [...repoGlobsOf(root).packageJsons, RepoRootFile.lockfile, RepoRootFile.installState],
  timeoutMs: 10 * 60_000,
  run: async ({ log, stopSignal }) => {
    const { fixMissingDependencies: fix } = await import('../commands/fix_missing_dependencies')
    await fix([], { yes: true, signal: stopSignal }, { logger: taskLogger(log) })
  },
})

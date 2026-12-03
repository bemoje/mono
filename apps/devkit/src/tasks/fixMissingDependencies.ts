import { RepoRootFile } from '@bemoje/monorepo/RepoRootFile'
import { defineTask } from '@bemoje/tasks/defineTask'
import { fixDashChars } from './fixDashChars'
import { fixEmptyFiles } from './fixEmptyFiles'
import { fixIndexTs } from './fixIndexTs'
import { fixWorkspaceImports } from './fixWorkspaceImports'
import { install } from './install'
import { repoGlobsOf } from '../lib/repoGlobs'
import { taskLogger } from '../lib/taskLogger'
import { withTaskCode } from '../lib/withTaskCode'

/**
 * Fails on a package that the code of a lib or app imports and its package.json does not list. With fix, it adds each
 * with `yarn workspace <name> add`. It follows the imports of every entry point through the whole repo, so it runs on
 * all of them.
 */
export const fixMissingDependencies = defineTask({
  name: 'fix-missing-dependencies',
  description:
    'Fail on a package that the code of a lib or app imports and its package.json does not list; with --fix, add it (yarn add).',
  inputFiles: ({ root }) => [
    ...repoGlobsOf(root).sourceFiles,
    ...repoGlobsOf(root).packageJsons,
    RepoRootFile.lockfile,
    ...repoGlobsOf(root).notTests,
    ...repoGlobsOf(root).gitIgnored,
  ],
  configFiles: withTaskCode(import.meta.url, (root) => repoGlobsOf(root).typescript.config),
  fixable: {
    // What `yarn add` writes
    outputFiles: ({ root }) => [
      ...repoGlobsOf(root).packageJsons,
      RepoRootFile.lockfile,
      RepoRootFile.installState,
    ],
    after: [install, fixEmptyFiles, fixDashChars, fixIndexTs, fixWorkspaceImports],
  },
  timeoutMs: 10 * 60_000,
  run: async ({ log, stopSignal, isFix }) => {
    const { fixMissingDependencies: fix } = await import('../commands/fix_missing_dependencies')
    await fix([], { yes: true, signal: stopSignal, isFix }, { logger: taskLogger(log) })
  },
})

import { RepoRootFile } from '@bemoje/monorepo/RepoRootFile'
import { dashChars } from './dashChars'
import { defineTask } from '@bemoje/tasks/defineTask'
import { emptyFiles } from './emptyFiles'
import { indexTs } from './indexTs'
import { install } from './install'
import { prettier } from './prettier'
import { repoGlobsOf } from '../lib/repoGlobs'
import { taskLogger } from '../lib/taskLogger'
import { withTaskCode } from '../lib/withTaskCode'
import { workspaceImports } from './workspaceImports'

/**
 * Fails on a package that the code of a lib or app imports and its package.json does not list. With fix, it adds each
 * with `yarn workspace <name> add`. It follows the imports of every entry point through the whole repo, so it runs on
 * all of them.
 */
export const missingDependencies = defineTask({
  name: 'missing-dependencies',
  alias: 'md',
  summary: 'Fail on an imported package that package.json does not list.',
  description: [
    'In the code of each lib and app, against its own package.json.',
    'With --fix, add it (yarn add).',
  ],
  inputFiles: ({ root }) => {
    return [
      ...repoGlobsOf(root).sourceFiles,
      ...repoGlobsOf(root).packageJsons,
      RepoRootFile.lockfile,
      ...repoGlobsOf(root).notTests,
      ...repoGlobsOf(root).gitIgnored,
    ]
  },
  configFiles: withTaskCode(import.meta.url, (root) => {
    return repoGlobsOf(root).typescript.config
  }),
  // Without fix it only reads
  isSafeToKill: true,
  fixable: {
    // What `yarn add` writes
    outputFiles: ({ root }) => {
      return [...repoGlobsOf(root).packageJsons, RepoRootFile.lockfile, RepoRootFile.installState]
    },
    after: [install, prettier, emptyFiles, dashChars, indexTs, workspaceImports],
  },
  timeoutMs: 10 * 60_000,
  run: async ({ log, stopSignal, isFix }) => {
    const { fixMissingDependencies } = await import('../commands/fix_missing_dependencies')
    await fixMissingDependencies({ signal: stopSignal, isFix }, { logger: taskLogger(log) })
  },
})
